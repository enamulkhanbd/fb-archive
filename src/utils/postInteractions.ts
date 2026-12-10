import type { OwnPostComment } from '../types/archive';

const FAVORITES_KEY = 'fb-archive:post-favorites:v1';
const NOTES_KEY = 'fb-archive:post-notes:v1';

export const POST_INTERACTIONS_EVENT = 'fb-archive:post-interactions-changed';

function emitChanged() {
  window.dispatchEvent(new Event(POST_INTERACTIONS_EVENT));
}

function readFavoritesSet(): Set<string> {
  try {
    const raw = localStorage.getItem(FAVORITES_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? new Set(arr) : new Set();
  } catch {
    return new Set();
  }
}

export function isPostFavorited(postId: string): boolean {
  return readFavoritesSet().has(postId);
}

export function togglePostFavorite(postId: string): boolean {
  const set = readFavoritesSet();
  const next = !set.has(postId);
  if (next) set.add(postId);
  else set.delete(postId);
  try {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(Array.from(set)));
  } catch {
    // Ignore storage quota errors
  }
  emitChanged();
  return next;
}

function readNotesMap(): Record<string, string> {
  try {
    const raw = localStorage.getItem(NOTES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function getPostNote(postId: string): string {
  return readNotesMap()[postId] || '';
}

export function savePostNote(postId: string, note: string): void {
  const map = readNotesMap();
  const trimmed = note.trim();
  if (trimmed) {
    map[postId] = trimmed;
  } else {
    delete map[postId];
  }
  try {
    localStorage.setItem(NOTES_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
  emitChanged();
}

/**
 * Binary-searches ascending `ownComments` for comments posted within
 * `[postTimestamp, postTimestamp + windowHours * 3600]`.
 */
export function findOwnCommentsForPost(
  ownComments: OwnPostComment[] | null | undefined,
  postTimestamp: number,
  windowHours = 48
): OwnPostComment[] {
  if (!ownComments || ownComments.length === 0 || !postTimestamp || postTimestamp <= 1) {
    return [];
  }

  const maxTs = postTimestamp + windowHours * 3600;

  // Lower bound binary search for first comment with timestamp >= postTimestamp
  let lo = 0;
  let hi = ownComments.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (ownComments[mid].timestamp < postTimestamp) {
      lo = mid + 1;
    } else {
      hi = mid;
    }
  }

  const matches: OwnPostComment[] = [];
  for (let i = lo; i < ownComments.length && matches.length < 10; i++) {
    const c = ownComments[i];
    if (c.timestamp > maxTs) break;
    if (c.text) matches.push(c);
  }
  return matches;
}
