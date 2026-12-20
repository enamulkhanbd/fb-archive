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
const MAX_UPLOAD_BYTES = 95 * 1024 * 1024; // 95 MB (safe under 100 MB Worker body cap)

interface UserPostMedia {
  uri: string;
  type: 'photo' | 'video';
  title?: string;
  description?: string;
  timestamp?: number;
}

interface UserPost {
  id: string;
  timestamp: number;
  updatedAt?: number;
  title: string;
  text: string;
  media: UserPostMedia[];
  places: Array<{ name: string; address: string; url: string }>;
  events: Array<{ name: string; startTimestamp: number; endTimestamp: number }>;
  links: Array<{ url: string; name: string }>;
  isMemory: boolean;
  source: 'user';
}

const MIME_EXT_MAP: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/gif': 'gif',
  'image/webp': 'webp',
  'image/avif': 'avif',
  'image/heic': 'heic',
  'image/heif': 'heif',
  'video/mp4': 'mp4',
  'video/quicktime': 'mov',
  'video/webm': 'webm',
  'video/x-m4v': 'm4v',
  'video/3gpp': '3gp',
};

function getSafeMediaExtension(file: File): string | null {
  const mime = (file.type || '').toLowerCase();
  if (MIME_EXT_MAP[mime]) return MIME_EXT_MAP[mime];
  const nameExt = (file.name.split('.').pop() || '').toLowerCase();
  if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'avif', 'heic', 'heif', 'mp4', 'mov', 'webm', 'm4v', '3gp'].includes(nameExt)) {
    return nameExt === 'jpeg' ? 'jpg' : nameExt;
  }
  return null;
}

function isAllowedMediaFile(file: File): 'photo' | 'video' | null {
  const mime = (file.type || '').toLowerCase();
  if (mime.startsWith('image/')) return 'photo';
  if (mime.startsWith('video/')) return 'video';
  const ext = getSafeMediaExtension(file);
  if (!ext) return null;
  if (['mp4', 'mov', 'webm', 'm4v', '3gp'].includes(ext)) return 'video';
  return 'photo';
}

function sanitizeUserMediaList(raw: unknown): UserPostMedia[] {
  if (!Array.isArray(raw)) return [];
  const out: UserPostMedia[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const uri = typeof obj.uri === 'string' ? obj.uri.trim() : '';
    const type = obj.type === 'video' ? 'video' : obj.type === 'photo' ? 'photo' : null;
    if (!uri.startsWith('/api/media/') || !type) continue;
    const rel = sanitizePath(uri.slice('/api/media/'.length));
    if (!rel || !rel.startsWith('user-posts/')) continue;
    out.push({
      uri: `/api/media/${rel}`,
      type,
      title: typeof obj.title === 'string' ? obj.title.slice(0, 200) : '',
      description: typeof obj.description === 'string' ? obj.description.slice(0, 1000) : '',
      timestamp: typeof obj.timestamp === 'number' && Number.isFinite(obj.timestamp) ? obj.timestamp : Math.floor(Date.now() / 1000),
    });
  }
  return out;
}

function userMediaUrlToR2Key(uri: string, prefix: string): string | null {
  if (!uri.startsWith('/api/media/')) return null;
  const rel = sanitizePath(uri.slice('/api/media/'.length));
  if (!rel || !rel.startsWith('user-posts/')) return null;
  return `${prefix}/media/${rel}`;
}

async function readUserPosts(bucket: R2Bucket, prefix: string): Promise<UserPost[]> {
  const key = `${prefix}/data/user-posts.json`;
  const obj = await bucket.get(key);
  if (!obj) return [];
  try {
    const parsed = await obj.json();
    return Array.isArray(parsed) ? (parsed as UserPost[]) : [];
  } catch {
    return [];
  }
}

async function writeUserPosts(bucket: R2Bucket, prefix: string, posts: UserPost[]): Promise<void> {
  const key = `${prefix}/data/user-posts.json`;
  const sorted = [...posts].sort((a, b) => b.timestamp - a.timestamp);
  await bucket.put(key, JSON.stringify(sorted), {
    httpMetadata: { contentType: 'application/json; charset=utf-8' },
  });
}

async function deleteUserMediaKeys(bucket: R2Bucket, uris: string[], prefix: string): Promise<void> {
  const keys = uris
    .map(uri => userMediaUrlToR2Key(uri, prefix))
    .filter((k): k is string => Boolean(k));
  if (keys.length === 0) return;
  await Promise.all(keys.map(key => bucket.delete(key).catch(() => undefined)));
}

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

    // --- User Media Upload ---
    if (pathname === '/api/user-media' && request.method === 'POST') {
      let formData: FormData;
      try {
        formData = await request.formData();
      } catch {
        return jsonResponse({ error: 'Invalid multipart form data' }, 400);
      }

      const file = formData.get('file');
      if (!(file instanceof File)) {
        return jsonResponse({ error: 'Missing file field' }, 400);
      }
      if (file.size === 0) {
        return jsonResponse({ error: 'File is empty' }, 400);
      }
      if (file.size > MAX_UPLOAD_BYTES) {
        return jsonResponse({ error: 'File exceeds 95 MB upload limit' }, 413);
      }

      const mediaType = isAllowedMediaFile(file);
      const ext = getSafeMediaExtension(file);
      if (!mediaType || !ext) {
        return jsonResponse({ error: 'Only image and video files are supported' }, 400);
      }

      const now = new Date();
      const yyyy = String(now.getUTCFullYear());
      const mm = String(now.getUTCMonth() + 1).padStart(2, '0');
      const rel = `user-posts/${yyyy}/${mm}/${crypto.randomUUID()}.${ext}`;
      const key = `${prefix}/media/${rel}`;
      const contentType = file.type || guessContentType(key);

      await env.ARCHIVE_BUCKET.put(key, file.stream(), {
        httpMetadata: { contentType },
      });

      return jsonResponse(
        {
          uri: `/api/media/${rel}`,
          type: mediaType,
          title: file.name.slice(0, 200),
          description: '',
          timestamp: Math.floor(Date.now() / 1000),
        } satisfies UserPostMedia,
        201
      );
    }

    // --- User Posts CRUD ---
    if (pathname === '/api/user-posts' && request.method === 'GET') {
      const posts = await readUserPosts(env.ARCHIVE_BUCKET, prefix);
      return jsonResponse({ posts }, 200, { 'Cache-Control': 'no-store' });
    }

    if (pathname === '/api/user-posts' && request.method === 'POST') {
      let body: { text?: unknown; media?: unknown } = {};
      try {
        body = (await request.json()) as { text?: unknown; media?: unknown };
      } catch {
        return jsonResponse({ error: 'Invalid JSON body' }, 400);
      }

      const text = typeof body.text === 'string' ? body.text.trim() : '';
      const media = sanitizeUserMediaList(body.media);
      if (!text && media.length === 0) {
        return jsonResponse({ error: 'Post must include text or at least one photo/video' }, 400);
      }

      const nowSec = Math.floor(Date.now() / 1000);
      const newPost: UserPost = {
        id: `user-${Date.now()}-${crypto.randomUUID().slice(0, 8)}`,
        timestamp: nowSec,
        title: '',
        text,
        media,
        places: [],
        events: [],
        links: [],
        isMemory: false,
        source: 'user',
      };

      const posts = await readUserPosts(env.ARCHIVE_BUCKET, prefix);
      posts.unshift(newPost);
      await writeUserPosts(env.ARCHIVE_BUCKET, prefix, posts);

      return jsonResponse({ post: newPost }, 201);
    }

    if (pathname.startsWith('/api/user-posts/')) {
      const postId = sanitizePath(pathname.slice('/api/user-posts/'.length));
      if (!postId || !postId.startsWith('user-')) {
        return jsonResponse({ error: 'Invalid post ID' }, 400);
      }

      if (request.method === 'PATCH') {
        let body: { text?: unknown; media?: unknown } = {};
        try {
          body = (await request.json()) as { text?: unknown; media?: unknown };
        } catch {
          return jsonResponse({ error: 'Invalid JSON body' }, 400);
        }

        const posts = await readUserPosts(env.ARCHIVE_BUCKET, prefix);
        const idx = posts.findIndex(p => p.id === postId);
        if (idx === -1) return jsonResponse({ error: 'Post not found' }, 404);

        const existing = posts[idx];
        const nextText = typeof body.text === 'string' ? body.text.trim() : existing.text;
        const nextMedia = body.media !== undefined ? sanitizeUserMediaList(body.media) : existing.media;
        if (!nextText && nextMedia.length === 0) {
          return jsonResponse({ error: 'Post must include text or at least one photo/video' }, 400);
        }

        const keptUris = new Set(nextMedia.map(m => m.uri));
        const removedUris = (existing.media || []).map(m => m.uri).filter(uri => !keptUris.has(uri));

        const updated: UserPost = {
          ...existing,
          text: nextText,
          media: nextMedia,
          updatedAt: Math.floor(Date.now() / 1000),
          source: 'user',
        };
        posts[idx] = updated;
        await writeUserPosts(env.ARCHIVE_BUCKET, prefix, posts);
        await deleteUserMediaKeys(env.ARCHIVE_BUCKET, removedUris, prefix);

        return jsonResponse({ post: updated }, 200);
      }

      if (request.method === 'DELETE') {
        const posts = await readUserPosts(env.ARCHIVE_BUCKET, prefix);
        const target = posts.find(p => p.id === postId);
        if (!target) return jsonResponse({ error: 'Post not found' }, 404);

        const remaining = posts.filter(p => p.id !== postId);
        await writeUserPosts(env.ARCHIVE_BUCKET, prefix, remaining);
        await deleteUserMediaKeys(
          env.ARCHIVE_BUCKET,
          (target.media || []).map(m => m.uri),
          prefix
        );

        return jsonResponse({ ok: true, id: postId }, 200);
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
