/// <reference types="@cloudflare/workers-types" />

interface Env {
  ARCHIVE_BUCKET: R2Bucket;
  ASSETS: Fetcher;
  ARCHIVE_PASSWORD?: string;
  SESSION_SECRET?: string;
  R2_PREFIX?: string;
}

const COOKIE_NAME = 'fb_archive_session';
const VISITOR_COOKIE_NAME = 'fb_archive_visitor';
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days
const VISITOR_TTL_SECONDS = 60 * 60 * 24 * 365; // 1 year
const MAX_UPLOAD_BYTES = 95 * 1024 * 1024; // 95 MB (safe under 100 MB Worker body cap)

interface PublicSections {
  posts: boolean;
  photos: boolean;
  videos: boolean;
  stories: boolean;
  groups: boolean;
  pages: boolean;
  events: boolean;
  memories: boolean;
}

interface VisibilityConfig {
  sections: PublicSections;
  hiddenPostIds: string[];
  hiddenMediaUris: string[];
  hiddenPostMedia?: Record<string, string[]>;
}

interface FollowersData {
  count: number;
  visitorHashes: string[];
}

const DEFAULT_PUBLIC_SECTIONS: PublicSections = {
  posts: true,
  photos: false,
  videos: false,
  stories: false,
  groups: false,
  pages: false,
  events: false,
  memories: false,
};

function normalizeVisibility(raw: unknown): VisibilityConfig {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const rawSections =
    obj.sections && typeof obj.sections === 'object' ? (obj.sections as Record<string, unknown>) : {};
  const sections: PublicSections = {
    posts: typeof rawSections.posts === 'boolean' ? rawSections.posts : DEFAULT_PUBLIC_SECTIONS.posts,
    photos: typeof rawSections.photos === 'boolean' ? rawSections.photos : DEFAULT_PUBLIC_SECTIONS.photos,
    videos: typeof rawSections.videos === 'boolean' ? rawSections.videos : DEFAULT_PUBLIC_SECTIONS.videos,
    stories: typeof rawSections.stories === 'boolean' ? rawSections.stories : DEFAULT_PUBLIC_SECTIONS.stories,
    groups: typeof rawSections.groups === 'boolean' ? rawSections.groups : DEFAULT_PUBLIC_SECTIONS.groups,
    pages: typeof rawSections.pages === 'boolean' ? rawSections.pages : DEFAULT_PUBLIC_SECTIONS.pages,
    events: typeof rawSections.events === 'boolean' ? rawSections.events : DEFAULT_PUBLIC_SECTIONS.events,
    memories: typeof rawSections.memories === 'boolean' ? rawSections.memories : DEFAULT_PUBLIC_SECTIONS.memories,
  };
  const hiddenPostIds = Array.isArray(obj.hiddenPostIds)
    ? Array.from(new Set(obj.hiddenPostIds.filter((id): id is string => typeof id === 'string' && id.length > 0)))
    : [];
  const rawPostMedia =
    obj.hiddenPostMedia && typeof obj.hiddenPostMedia === 'object'
      ? (obj.hiddenPostMedia as Record<string, unknown>)
      : {};
  const hiddenPostMedia: Record<string, string[]> = {};
  for (const [postId, uris] of Object.entries(rawPostMedia)) {
    if (Array.isArray(uris)) {
      hiddenPostMedia[postId] = uris.filter((u): u is string => typeof u === 'string' && u.startsWith('/api/media/'));
    }
  }
  const hiddenMediaSet = new Set<string>(
    Array.isArray(obj.hiddenMediaUris)
      ? obj.hiddenMediaUris.filter((u): u is string => typeof u === 'string' && u.startsWith('/api/media/'))
      : []
  );
  for (const uris of Object.values(hiddenPostMedia)) {
    for (const u of uris) hiddenMediaSet.add(u);
  }
  return {
    sections,
    hiddenPostIds,
    hiddenMediaUris: Array.from(hiddenMediaSet),
    hiddenPostMedia,
  };
}

const VISIBILITY_CACHE_TTL_MS = 30_000;
let cachedVisibility: { prefix: string; data: VisibilityConfig; expiresAt: number } | null = null;

async function readVisibility(bucket: R2Bucket, prefix: string): Promise<VisibilityConfig> {
  const now = Date.now();
  if (cachedVisibility && cachedVisibility.prefix === prefix && cachedVisibility.expiresAt > now) {
    return cachedVisibility.data;
  }
  const obj = await bucket.get(`${prefix}/data/visibility.json`);
  const data = !obj
    ? normalizeVisibility(null)
    : await obj.json().then(normalizeVisibility).catch(() => normalizeVisibility(null));
  cachedVisibility = { prefix, data, expiresAt: now + VISIBILITY_CACHE_TTL_MS };
  return data;
}

async function writeVisibility(bucket: R2Bucket, prefix: string, config: VisibilityConfig): Promise<void> {
  await bucket.put(`${prefix}/data/visibility.json`, JSON.stringify(config), {
    httpMetadata: { contentType: 'application/json; charset=utf-8' },
  });
  cachedVisibility = { prefix, data: config, expiresAt: Date.now() + VISIBILITY_CACHE_TTL_MS };
}

async function readFollowers(bucket: R2Bucket, prefix: string): Promise<FollowersData> {
  const obj = await bucket.get(`${prefix}/data/followers.json`);
  if (!obj) return { count: 0, visitorHashes: [] };
  try {
    const parsed = (await obj.json()) as Partial<FollowersData>;
    const hashes = Array.isArray(parsed.visitorHashes)
      ? Array.from(new Set(parsed.visitorHashes.filter((h): h is string => typeof h === 'string' && h.length > 0)))
      : [];
    return {
      count: typeof parsed.count === 'number' && parsed.count >= 0 ? Math.max(parsed.count, hashes.length) : hashes.length,
      visitorHashes: hashes,
    };
  } catch {
    return { count: 0, visitorHashes: [] };
  }
}

async function writeFollowers(bucket: R2Bucket, prefix: string, data: FollowersData): Promise<void> {
  await bucket.put(`${prefix}/data/followers.json`, JSON.stringify(data), {
    httpMetadata: { contentType: 'application/json; charset=utf-8' },
  });
}

async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
  return toHex(digest);
}

function getAllowedSectionForDataPath(rel: string): keyof PublicSections | 'always-public' | 'private' {
  if (rel === 'manifest.json' || rel === 'profile.json') return 'always-public';
  if (/^posts\/years\/\d{4}\.json$/.test(rel)) return 'posts';
  if (rel.startsWith('media/photos')) return 'photos';
  if (rel === 'media/videos.json') return 'videos';
  if (rel === 'media/stories.json') return 'stories';
  if (rel.startsWith('groups/')) return 'groups';
  if (rel.startsWith('pages/')) return 'pages';
  if (rel.startsWith('events/')) return 'events';
  return 'private';
}

function sanitizeManifestForPublic(raw: Record<string, unknown>, hiddenCount: number): Record<string, unknown> {
  const rawCounts =
    raw.counts && typeof raw.counts === 'object' ? (raw.counts as Record<string, unknown>) : {};
  const postsCount = typeof rawCounts.posts === 'number' ? Math.max(0, rawCounts.posts - hiddenCount) : 0;
  return {
    generatedAt: raw.generatedAt ?? '',
    profile: raw.profile ?? {},
    counts: {
      posts: postsCount,
      albums: 0,
      photos: 0,
      videos: 0,
      stories: 0,
      groups: 0,
      groupPosts: 0,
      groupComments: 0,
      friends: 0,
      followers: 0,
      following: 0,
      messageThreads: 0,
      messages: 0,
      pagesLiked: 0,
      pagesFollowed: 0,
      pagesOwned: 0,
      events: 0,
      savedItems: 0,
      comments: 0,
      reactions: 0,
      notifications: 0,
    },
    years: Array.isArray(raw.years) ? raw.years : [],
  };
}

function sanitizeProfileForPublic(raw: Record<string, unknown>): Record<string, unknown> {
  return {
    name: raw.name ?? '',
    firstName: raw.firstName ?? '',
    lastName: raw.lastName ?? '',
    otherNames: Array.isArray(raw.otherNames) ? raw.otherNames : [],
    username: raw.username ?? '',
    bio: raw.bio ?? '',
    aboutMe: raw.aboutMe ?? '',
    favoriteQuotes: raw.favoriteQuotes ?? '',
    birthday: null,
    gender: '',
    currentCity: raw.currentCity ?? '',
    hometown: raw.hometown ?? '',
    placesLived: [],
    relationship: null,
    work: Array.isArray(raw.work) ? raw.work : [],
    education: Array.isArray(raw.education) ? raw.education : [],
    languages: Array.isArray(raw.languages) ? raw.languages : [],
    websites: Array.isArray(raw.websites) ? raw.websites : [],
    registrationTimestamp: typeof raw.registrationTimestamp === 'number' ? raw.registrationTimestamp : 0,
    avatar: raw.avatar ?? '',
    coverPhoto: raw.coverPhoto ?? '',
    books: Array.isArray(raw.books) ? raw.books : [],
    moviesAndTv: Array.isArray(raw.moviesAndTv) ? raw.moviesAndTv : [],
    profileUpdates: [],
  };
}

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

    // --- Determine Admin Auth Status ---
    const isAdmin = !env.ARCHIVE_PASSWORD
      ? true
      : await verifySessionToken(getCookie(request, COOKIE_NAME), secret);

    // --- Public Config & Follow Endpoints ---
    if (pathname === '/api/public/config' && request.method === 'GET') {
      const [visibility, followers] = await Promise.all([
        readVisibility(env.ARCHIVE_BUCKET, prefix),
        readFollowers(env.ARCHIVE_BUCKET, prefix),
      ]);
      const visitorId = getCookie(request, VISITOR_COOKIE_NAME);
      const isFollowing = visitorId
        ? followers.visitorHashes.includes(await sha256Hex(visitorId))
        : false;
      return jsonResponse(
        {
          sections: visibility.sections,
          followerCount: followers.count,
          isFollowing,
        },
        200,
        { 'Cache-Control': 'no-store' }
      );
    }

    if (pathname === '/api/follow' && request.method === 'GET') {
      const followers = await readFollowers(env.ARCHIVE_BUCKET, prefix);
      const visitorId = getCookie(request, VISITOR_COOKIE_NAME);
      const isFollowing = visitorId
        ? followers.visitorHashes.includes(await sha256Hex(visitorId))
        : false;
      return jsonResponse({ count: followers.count, isFollowing }, 200, { 'Cache-Control': 'no-store' });
    }

    if (pathname === '/api/follow' && request.method === 'POST') {
      let visitorId = getCookie(request, VISITOR_COOKIE_NAME);
      let setVisitorCookie: string | null = null;
      if (!visitorId) {
        visitorId = crypto.randomUUID();
        setVisitorCookie = [
          `${VISITOR_COOKIE_NAME}=${encodeURIComponent(visitorId)}`,
          'Path=/',
          'HttpOnly',
          'SameSite=Lax',
          `Max-Age=${VISITOR_TTL_SECONDS}`,
          ...(isHttps ? ['Secure'] : []),
        ].join('; ');
      }

      const hash = await sha256Hex(visitorId);
      const followers = await readFollowers(env.ARCHIVE_BUCKET, prefix);
      const hashSet = new Set(followers.visitorHashes);
      let isFollowing: boolean;
      if (hashSet.has(hash)) {
        hashSet.delete(hash);
        isFollowing = false;
      } else {
        hashSet.add(hash);
        isFollowing = true;
      }
      const nextHashes = Array.from(hashSet);
      const nextData: FollowersData = {
        count: nextHashes.length,
        visitorHashes: nextHashes,
      };
      await writeFollowers(env.ARCHIVE_BUCKET, prefix, nextData);

      return jsonResponse(
        { count: nextData.count, isFollowing },
        200,
        {
          'Cache-Control': 'no-store',
          ...(setVisitorCookie ? { 'Set-Cookie': setVisitorCookie } : {}),
        }
      );
    }

    // --- Admin Visibility Management Endpoints ---
    if (pathname === '/api/visibility' && request.method === 'GET') {
      if (!isAdmin) return jsonResponse({ error: 'Unauthorized' }, 401);
      const visibility = await readVisibility(env.ARCHIVE_BUCKET, prefix);
      return jsonResponse(
        {
          sections: visibility.sections,
          hiddenPostIds: visibility.hiddenPostIds,
          hiddenMediaUris: visibility.hiddenMediaUris,
        },
        200,
        { 'Cache-Control': 'no-store' }
      );
    }

    if (pathname === '/api/visibility' && request.method === 'PATCH') {
      if (!isAdmin) return jsonResponse({ error: 'Unauthorized' }, 401);
      let body: {
        sections?: Partial<PublicSections>;
        togglePostId?: unknown;
        hidden?: unknown;
        mediaUris?: unknown;
      } = {};
      try {
        body = (await request.json()) as typeof body;
      } catch {
        return jsonResponse({ error: 'Invalid JSON body' }, 400);
      }

      const current = await readVisibility(env.ARCHIVE_BUCKET, prefix);
      const nextSections: PublicSections = { ...current.sections };
      if (body.sections && typeof body.sections === 'object') {
        for (const key of Object.keys(DEFAULT_PUBLIC_SECTIONS) as Array<keyof PublicSections>) {
          if (typeof body.sections[key] === 'boolean') {
            nextSections[key] = body.sections[key]!;
          }
        }
      }

      const hiddenPostSet = new Set(current.hiddenPostIds);
      const hiddenPostMedia: Record<string, string[]> = { ...(current.hiddenPostMedia || {}) };

      if (typeof body.togglePostId === 'string' && body.togglePostId.trim()) {
        const postId = body.togglePostId.trim();
        const shouldHide =
          typeof body.hidden === 'boolean' ? body.hidden : !hiddenPostSet.has(postId);
        if (shouldHide) {
          hiddenPostSet.add(postId);
          if (Array.isArray(body.mediaUris)) {
            const safeUris = body.mediaUris.filter(
              (u): u is string => typeof u === 'string' && u.startsWith('/api/media/')
            );
            if (safeUris.length > 0) {
              hiddenPostMedia[postId] = safeUris;
            }
          }
        } else {
          hiddenPostSet.delete(postId);
          delete hiddenPostMedia[postId];
        }
      }

      const nextHiddenMediaSet = new Set<string>();
      for (const uris of Object.values(hiddenPostMedia)) {
        for (const u of uris) nextHiddenMediaSet.add(u);
      }

      const nextConfig: VisibilityConfig = {
        sections: nextSections,
        hiddenPostIds: Array.from(hiddenPostSet),
        hiddenMediaUris: Array.from(nextHiddenMediaSet),
        hiddenPostMedia,
      };
      await writeVisibility(env.ARCHIVE_BUCKET, prefix, nextConfig);

      return jsonResponse(
        {
          sections: nextConfig.sections,
          hiddenPostIds: nextConfig.hiddenPostIds,
          hiddenMediaUris: nextConfig.hiddenMediaUris,
        },
        200,
        { 'Cache-Control': 'no-store' }
      );
    }

    // --- User Posts GET (Public filtered / Admin full) ---
    if (pathname === '/api/user-posts' && request.method === 'GET') {
      const posts = await readUserPosts(env.ARCHIVE_BUCKET, prefix);
      if (isAdmin) {
        return jsonResponse({ posts }, 200, { 'Cache-Control': 'no-store' });
      }
      const visibility = await readVisibility(env.ARCHIVE_BUCKET, prefix);
      if (!visibility.sections.posts) {
        return jsonResponse({ posts: [] }, 200, { 'Cache-Control': 'no-store' });
      }
      const hiddenSet = new Set(visibility.hiddenPostIds);
      const visible = posts.filter(p => !hiddenSet.has(p.id));
      return jsonResponse({ posts: visible }, 200, { 'Cache-Control': 'no-store' });
    }

    // --- Public-Safe Data JSON Proxy ---
    if (pathname.startsWith('/api/data/') && request.method === 'GET') {
      const rel = sanitizePath(pathname.slice('/api/data/'.length));
      if (!rel) return jsonResponse({ error: 'Invalid path' }, 400);

      if (!isAdmin) {
        const access = getAllowedSectionForDataPath(rel);
        if (access === 'private') {
          return jsonResponse({ error: 'Unauthorized' }, 401);
        }
        const visibility = await readVisibility(env.ARCHIVE_BUCKET, prefix);
        if (access !== 'always-public' && !visibility.sections[access]) {
          return jsonResponse({ error: 'Unauthorized' }, 401);
        }

        const key = `${prefix}/data/${rel}`;
        const obj = await env.ARCHIVE_BUCKET.get(key);
        if (!obj) return jsonResponse({ error: 'Not found' }, 404);

        if (rel === 'manifest.json') {
          const parsed = (await obj.json()) as Record<string, unknown>;
          return jsonResponse(
            sanitizeManifestForPublic(parsed, visibility.hiddenPostIds.length),
            200,
            { 'Cache-Control': 'public, max-age=30, stale-while-revalidate=120' }
          );
        }

        if (rel === 'profile.json') {
          const parsed = (await obj.json()) as Record<string, unknown>;
          return jsonResponse(sanitizeProfileForPublic(parsed), 200, {
            'Cache-Control': 'public, max-age=60, stale-while-revalidate=300',
          });
        }

        if (/^posts\/years\/\d{4}\.json$/.test(rel)) {
          const parsed = await obj.json();
          const hiddenSet = new Set(visibility.hiddenPostIds);
          const filtered = Array.isArray(parsed)
            ? parsed.filter((p: { id?: string }) => !p?.id || !hiddenSet.has(p.id))
            : [];
          return jsonResponse(filtered, 200, {
            'Cache-Control': 'public, max-age=30, stale-while-revalidate=120',
          });
        }

        const headers = new Headers();
        headers.set('Content-Type', 'application/json; charset=utf-8');
        headers.set('Cache-Control', 'public, max-age=60');
        if (obj.httpEtag) headers.set('ETag', obj.httpEtag);
        return new Response(obj.body, { status: 200, headers });
      }

      const key = `${prefix}/data/${rel}`;
      const obj = await env.ARCHIVE_BUCKET.get(key);
      if (!obj) return jsonResponse({ error: 'Not found' }, 404);

      const headers = new Headers();
      headers.set('Content-Type', 'application/json; charset=utf-8');
      headers.set('Cache-Control', 'private, max-age=300');
      if (obj.httpEtag) headers.set('ETag', obj.httpEtag);
      return new Response(obj.body, { status: 200, headers });
    }

    // --- Media Proxy with HTTP Range Support (Public unless hidden by admin) ---
    if (pathname.startsWith('/api/media/') && (request.method === 'GET' || request.method === 'HEAD')) {
      const rel = sanitizePath(pathname.slice('/api/media/'.length));
      if (!rel) return new Response('Invalid path', { status: 400 });

      if (!isAdmin) {
        const visibility = await readVisibility(env.ARCHIVE_BUCKET, prefix);
        if (visibility.hiddenMediaUris.includes(`/api/media/${rel}`)) {
          return new Response('Forbidden', { status: 403 });
        }
      }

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
          headers.set('Cache-Control', isAdmin ? 'private, max-age=86400' : 'public, max-age=86400');
          return new Response(request.method === 'HEAD' ? null : obj.body, { status: 206, headers });
        }
      }

      const obj = await env.ARCHIVE_BUCKET.get(key);
      if (!obj) return new Response('Not found', { status: 404 });

      const headers = new Headers();
      headers.set('Content-Type', obj.httpMetadata?.contentType || guessContentType(key));
      headers.set('Content-Length', String(obj.size));
      headers.set('Accept-Ranges', 'bytes');
      headers.set('Cache-Control', isAdmin ? 'private, max-age=86400' : 'public, max-age=3600');
      if (obj.httpEtag) headers.set('ETag', obj.httpEtag);
      return new Response(request.method === 'HEAD' ? null : obj.body, { status: 200, headers });
    }

    // --- Require Admin Authentication for all mutations below ---
    if (!isAdmin) {
      return jsonResponse({ error: 'Unauthorized' }, 401);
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

    // --- User Posts Mutations (POST / PATCH / DELETE, Admin-only) ---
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

    return jsonResponse({ error: 'Not found' }, 404);
  },
};
