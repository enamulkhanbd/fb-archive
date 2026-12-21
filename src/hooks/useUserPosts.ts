import { useEffect, useState } from 'react';
import type { ArchivePost, MediaItem } from '../types/archive';

export const USER_POSTS_CHANGED_EVENT = 'fb-archive:user-posts-changed';

let cachedPosts: ArchivePost[] | null = null;
let inflightPromise: Promise<ArchivePost[]> | null = null;

function setCachedPosts(next: ArchivePost[]) {
  const sorted = [...next].sort((a, b) => b.timestamp - a.timestamp);
  cachedPosts = sorted;
  window.dispatchEvent(new Event(USER_POSTS_CHANGED_EVENT));
}

export function resetUserPostsCache() {
  cachedPosts = null;
  inflightPromise = null;
  window.dispatchEvent(new Event(USER_POSTS_CHANGED_EVENT));
}

export async function fetchUserPosts(force = false): Promise<ArchivePost[]> {
  if (!force && cachedPosts !== null) return cachedPosts;
  if (!force && inflightPromise) return inflightPromise;

  inflightPromise = fetch('/api/user-posts')
    .then(async res => {
      if (!res.ok) throw new Error(`Failed to load user posts (${res.status})`);
      const data = (await res.json()) as { posts?: ArchivePost[] };
      const posts = Array.isArray(data.posts) ? data.posts : [];
      cachedPosts = [...posts].sort((a, b) => b.timestamp - a.timestamp);
      return cachedPosts;
    })
    .finally(() => {
      inflightPromise = null;
    });

  return inflightPromise;
}

export function useUserPosts() {
  const [posts, setPosts] = useState<ArchivePost[]>(() => cachedPosts ?? []);
  const [loading, setLoading] = useState<boolean>(() => cachedPosts === null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const syncFromCache = () => {
      if (cachedPosts !== null) {
        setPosts(cachedPosts);
        setLoading(false);
      }
    };

    window.addEventListener(USER_POSTS_CHANGED_EVENT, syncFromCache);

    if (cachedPosts === null) {
      setLoading(true);
      fetchUserPosts()
        .then(loaded => {
          if (cancelled) return;
          setPosts(loaded);
          setError(null);
          setLoading(false);
        })
        .catch(err => {
          if (cancelled) return;
          setError(err instanceof Error ? err.message : 'Failed to load user posts');
          setLoading(false);
        });
    } else {
      syncFromCache();
    }

    return () => {
      cancelled = true;
      window.removeEventListener(USER_POSTS_CHANGED_EVENT, syncFromCache);
    };
  }, []);

  return { posts, loading, error };
}

export function uploadUserMedia(
  file: File,
  onProgress?: (percent: number) => void
): Promise<MediaItem> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/user-media', true);

    xhr.upload.addEventListener('progress', event => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    });

    xhr.addEventListener('load', () => {
      let body: unknown = null;
      try {
        body = JSON.parse(xhr.responseText);
      } catch {
        // ignore JSON parse failure
      }
      if (xhr.status >= 200 && xhr.status < 300 && body && typeof body === 'object' && 'uri' in body) {
        if (onProgress) onProgress(100);
        resolve(body as MediaItem);
      } else {
        const msg =
          body && typeof body === 'object' && 'error' in body && typeof body.error === 'string'
            ? body.error
            : `Upload failed (${xhr.status})`;
        reject(new Error(msg));
      }
    });

    xhr.addEventListener('error', () => reject(new Error('Network error while uploading file')));
    xhr.addEventListener('abort', () => reject(new Error('Upload cancelled')));

    const form = new FormData();
    form.append('file', file);
    xhr.send(form);
  });
}

export async function createUserPost(payload: {
  text: string;
  media: MediaItem[];
}): Promise<ArchivePost> {
  const res = await fetch('/api/user-posts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const body = (await res.json().catch(() => ({}))) as { post?: ArchivePost; error?: string };
  if (!res.ok || !body.post) {
    throw new Error(body.error || `Failed to create post (${res.status})`);
  }
  const current = cachedPosts ?? [];
  setCachedPosts([body.post, ...current.filter(p => p.id !== body.post!.id)]);
  return body.post;
}

export async function updateUserPost(
  id: string,
  payload: { text: string; media: MediaItem[] }
): Promise<ArchivePost> {
  const res = await fetch(`/api/user-posts/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const body = (await res.json().catch(() => ({}))) as { post?: ArchivePost; error?: string };
  if (!res.ok || !body.post) {
    throw new Error(body.error || `Failed to update post (${res.status})`);
  }
  const current = cachedPosts ?? [];
  setCachedPosts(current.map(p => (p.id === id ? body.post! : p)));
  return body.post;
}

export async function deleteUserPost(id: string): Promise<void> {
  const res = await fetch(`/api/user-posts/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error || `Failed to delete post (${res.status})`);
  }
  const current = cachedPosts ?? [];
  setCachedPosts(current.filter(p => p.id !== id));
}
