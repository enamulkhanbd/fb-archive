/// <reference types="@cloudflare/workers-types" />

interface Env {
  ARCHIVE_BUCKET: R2Bucket;
  ASSETS: Fetcher;
  ARCHIVE_PASSWORD?: string;
  SESSION_SECRET?: string;
  R2_PREFIX?: string;
}

const COOKIE_NAME = 'fb_archive_session';
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days

function toHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function signPayload(payload: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload));
  return toHex(sig);
}

async function createSessionToken(secret: string): Promise<string> {
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  const payload = `v1.${exp}`;
  const sig = await signPayload(payload, secret);
  return `${payload}.${sig}`;
}

async function verifySessionToken(token: string | null, secret: string): Promise<boolean> {
  if (!token || !secret) return false;
  const parts = token.split('.');
  if (parts.length !== 3 || parts[0] !== 'v1') return false;
  const exp = Number(parts[1]);
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) return false;
  const expected = await signPayload(`${parts[0]}.${parts[1]}`, secret);
  return timingSafeEqual(parts[2], expected);
}

function getCookie(request: Request, name: string): string | null {
  const header = request.headers.get('Cookie');
  if (!header) return null;
  for (const part of header.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return decodeURIComponent(v.join('='));
  }
  return null;
}

function jsonResponse(data: unknown, status = 200, extraHeaders?: Record<string, string>): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...extraHeaders,
    },
  });
}

function guessContentType(key: string): string {
  const lower = key.toLowerCase();
  if (lower.endsWith('.json')) return 'application/json; charset=utf-8';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.gif')) return 'image/gif';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.svg')) return 'image/svg+xml';
  if (lower.endsWith('.mp4')) return 'video/mp4';
  if (lower.endsWith('.mov')) return 'video/quicktime';
  if (lower.endsWith('.webm')) return 'video/webm';
  if (lower.endsWith('.mp3')) return 'audio/mpeg';
  if (lower.endsWith('.m4a')) return 'audio/mp4';
  if (lower.endsWith('.wav')) return 'audio/wav';
  if (lower.endsWith('.ogg')) return 'audio/ogg';
  if (lower.endsWith('.pdf')) return 'application/pdf';
  return 'application/octet-stream';
}

function sanitizePath(raw: string): string | null {
  const decoded = decodeURIComponent(raw).replace(/^\/+/, '');
  if (!decoded || decoded.includes('..') || decoded.includes('\\')) return null;
  return decoded;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const { pathname } = url;

    // Non-API requests fall through to static SPA assets
    if (!pathname.startsWith('/api/')) {
      return env.ASSETS.fetch(request);
    }

    const secret = env.SESSION_SECRET || env.ARCHIVE_PASSWORD || '';
    const prefix = (env.R2_PREFIX || 'facebook').replace(/^\/+|\/+$/g, '');
    const isHttps = url.protocol === 'https:';

    // --- Auth Endpoints ---
    if (pathname === '/api/auth/me' && request.method === 'GET') {
      if (!env.ARCHIVE_PASSWORD) {
        return jsonResponse({ authenticated: true, authEnabled: false });
      }
      const token = getCookie(request, COOKIE_NAME);
      const authenticated = await verifySessionToken(token, secret);
      return jsonResponse({ authenticated, authEnabled: true });
    }

    if (pathname === '/api/auth/login' && request.method === 'POST') {
      if (!env.ARCHIVE_PASSWORD) {
        return jsonResponse({ ok: true, authenticated: true });
      }
      let body: { password?: string } = {};
      try {
        body = (await request.json()) as { password?: string };
      } catch {
        return jsonResponse({ error: 'Invalid request body' }, 400);
      }

      const provided = typeof body.password === 'string' ? body.password : '';
      if (!timingSafeEqual(provided, env.ARCHIVE_PASSWORD)) {
        return jsonResponse({ error: 'Incorrect password' }, 401);
      }

      const token = await createSessionToken(secret);
      const cookieFlags = [
        `${COOKIE_NAME}=${encodeURIComponent(token)}`,
        'Path=/',
        'HttpOnly',
        'SameSite=Lax',
        `Max-Age=${SESSION_TTL_SECONDS}`,
        ...(isHttps ? ['Secure'] : []),
      ].join('; ');

      return jsonResponse({ ok: true, authenticated: true }, 200, {
        'Set-Cookie': cookieFlags,
      });
    }

    if (pathname === '/api/auth/logout' && request.method === 'POST') {
      const clearFlags = [
        `${COOKIE_NAME}=`,
        'Path=/',
        'HttpOnly',
        'SameSite=Lax',
        'Max-Age=0',
        ...(isHttps ? ['Secure'] : []),
      ].join('; ');
      return jsonResponse({ ok: true }, 200, { 'Set-Cookie': clearFlags });
    }

    // --- Require Authentication for all /api/data/* and /api/media/* ---
    if (env.ARCHIVE_PASSWORD) {
      const token = getCookie(request, COOKIE_NAME);
      const ok = await verifySessionToken(token, secret);
      if (!ok) {
        return jsonResponse({ error: 'Unauthorized' }, 401);
      }
    }

    // --- Data JSON Proxy ---
    if (pathname.startsWith('/api/data/') && request.method === 'GET') {
      const rel = sanitizePath(pathname.slice('/api/data/'.length));
      if (!rel) return jsonResponse({ error: 'Invalid path' }, 400);

      const key = `${prefix}/data/${rel}`;
      const obj = await env.ARCHIVE_BUCKET.get(key);
      if (!obj) return jsonResponse({ error: 'Not found' }, 404);

      const headers = new Headers();
      headers.set('Content-Type', 'application/json; charset=utf-8');
      headers.set('Cache-Control', 'private, max-age=300');
      if (obj.httpEtag) headers.set('ETag', obj.httpEtag);
      return new Response(obj.body, { status: 200, headers });
    }

    // --- Media Proxy with HTTP Range Support (for Video/Audio seeking) ---
    if (pathname.startsWith('/api/media/') && (request.method === 'GET' || request.method === 'HEAD')) {
      const rel = sanitizePath(pathname.slice('/api/media/'.length));
      if (!rel) return new Response('Invalid path', { status: 400 });

      const key = `${prefix}/media/${rel}`;
      const rangeHeader = request.headers.get('Range');

      if (rangeHeader) {
        const match = rangeHeader.match(/bytes=(\d+)-(\d*)/);
        if (match) {
          const head = await env.ARCHIVE_BUCKET.head(key);
          if (!head) return new Response('Not found', { status: 404 });

          const totalSize = head.size;
          const start = Number(match[1]);
          const end = match[2] ? Math.min(Number(match[2]), totalSize - 1) : totalSize - 1;
          if (start >= totalSize || start > end) {
            return new Response('Range Not Satisfiable', {
              status: 416,
              headers: { 'Content-Range': `bytes */${totalSize}` },
            });
          }

          const length = end - start + 1;
          const obj = await env.ARCHIVE_BUCKET.get(key, { range: { offset: start, length } });
          if (!obj) return new Response('Not found', { status: 404 });

          const headers = new Headers();
          headers.set('Content-Type', head.httpMetadata?.contentType || guessContentType(key));
          headers.set('Content-Range', `bytes ${start}-${end}/${totalSize}`);
          headers.set('Content-Length', String(length));
          headers.set('Accept-Ranges', 'bytes');
          headers.set('Cache-Control', 'private, max-age=86400');
          return new Response(request.method === 'HEAD' ? null : obj.body, { status: 206, headers });
        }
      }

      const obj = await env.ARCHIVE_BUCKET.get(key);
      if (!obj) return new Response('Not found', { status: 404 });

      const headers = new Headers();
      headers.set('Content-Type', obj.httpMetadata?.contentType || guessContentType(key));
      headers.set('Content-Length', String(obj.size));
      headers.set('Accept-Ranges', 'bytes');
      headers.set('Cache-Control', 'private, max-age=86400');
      if (obj.httpEtag) headers.set('ETag', obj.httpEtag);
      return new Response(request.method === 'HEAD' ? null : obj.body, { status: 200, headers });
    }

    return jsonResponse({ error: 'Not found' }, 404);
  },
};
