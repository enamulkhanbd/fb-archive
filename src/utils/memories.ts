import type {
  ActivityComment,
  ArchivePost,
  ArchiveStory,
  ArchiveVideo,
  EventItem,
  EventsData,
  FriendsData,
  PersonItem,
} from '../types/archive';

export interface HiddenDateRange {
  id: string;
  start: string; // YYYY-MM-DD
  end: string; // YYYY-MM-DD
  label?: string;
}

export interface MemoriesPreferences {
  hiddenPeople: string[];
  hiddenDateRanges: HiddenDateRange[];
}

export interface MemoryEventItem extends EventItem {
  status: 'hosted' | 'joined' | 'interested';
}

export interface YearMemoryGroup {
  year: number;
  yearsAgo: number;
  posts: ArchivePost[];
  friends: PersonItem[];
  stories: ArchiveStory[];
  videos: ArchiveVideo[];
  events: MemoryEventItem[];
  comments: ActivityComment[];
  isJoinAnniversary: boolean;
}

export interface DayMemoriesResult {
  month: number;
  day: number;
  groups: YearMemoryGroup[];
  counts: {
    total: number;
    posts: number;
    friends: number;
    stories: number;
    videos: number;
    events: number;
    comments: number;
    milestones: number;
  };
  hiddenCount: number;
}

export interface WeeklyDayBucket {
  month: number;
  day: number;
  daysAgo: number;
  result: DayMemoriesResult;
}

const PREFS_STORAGE_KEY = 'fb-archive:memories-prefs:v1';

const DAYS_IN_MONTH = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

export function getDaysInMonth(month: number): number {
  return DAYS_IN_MONTH[month - 1] || 31;
}

export function formatMonthDayKey(month: number, day: number): string {
  return `${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function getLocalDateParts(timestampSec: number): {
  year: number;
  month: number;
  day: number;
  isoDate: string;
  key: string;
} | null {
  if (!timestampSec || timestampSec <= 1) return null;
  const d = new Date(timestampSec * 1000);
  if (Number.isNaN(d.getTime())) return null;
  const year = d.getFullYear();
  const month = d.getMonth() + 1;
  const day = d.getDate();
  const mm = String(month).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return {
    year,
    month,
    day,
    isoDate: `${year}-${mm}-${dd}`,
    key: `${mm}-${dd}`,
  };
}

/**
 * Steps a (month, day) pair forward or backward by `delta` days using a leap year
 * (2024) calendar so Feb 29 is preserved cleanly.
 */
export function shiftMonthDay(
  month: number,
  day: number,
  deltaDays: number
): { month: number; day: number } {
  const base = new Date(Date.UTC(2024, month - 1, day));
  base.setUTCDate(base.getUTCDate() + deltaDays);
  return {
    month: base.getUTCMonth() + 1,
    day: base.getUTCDate(),
  };
}

/**
 * Because `posts/on-this-day.json` is pre-indexed by UTC MM-DD, a post near midnight
 * in the viewer's local timezone may sit in the previous or next UTC day bucket.
 * Reading [prev, curr, next] and filtering by local month/day guarantees exact local matching.
 */
export function getLocalPostsForDate(
  onThisDay: Record<string, ArchivePost[]> | null | undefined,
  month: number,
  day: number
): ArchivePost[] {
  if (!onThisDay) return [];
  const prev = shiftMonthDay(month, day, -1);
  const next = shiftMonthDay(month, day, 1);
  const keys = Array.from(
    new Set([
      formatMonthDayKey(prev.month, prev.day),
      formatMonthDayKey(month, day),
      formatMonthDayKey(next.month, next.day),
    ])
  );

  const seen = new Set<string>();
  const matched: ArchivePost[] = [];

  for (const k of keys) {
    const bucket = onThisDay[k];
    if (!bucket) continue;
    for (const post of bucket) {
      if (seen.has(post.id)) continue;
      const parts = getLocalDateParts(post.timestamp);
      if (parts && parts.month === month && parts.day === day) {
        seen.add(post.id);
        matched.push(post);
      }
    }
  }

  return matched.sort((a, b) => b.timestamp - a.timestamp);
}

export function getLocalCommentsForDate(
  commentsOnThisDay: Record<string, ActivityComment[]> | null | undefined,
  month: number,
  day: number
): ActivityComment[] {
  if (!commentsOnThisDay) return [];
  const prev = shiftMonthDay(month, day, -1);
  const next = shiftMonthDay(month, day, 1);
  const keys = Array.from(
    new Set([
      formatMonthDayKey(prev.month, prev.day),
      formatMonthDayKey(month, day),
      formatMonthDayKey(next.month, next.day),
    ])
  );

  const seen = new Set<string>();
  const matched: ActivityComment[] = [];

  for (const k of keys) {
    const bucket = commentsOnThisDay[k];
    if (!bucket) continue;
    for (const c of bucket) {
      if (seen.has(c.id)) continue;
      const parts = getLocalDateParts(c.timestamp);
      if (parts && parts.month === month && parts.day === day) {
        seen.add(c.id);
        matched.push(c);
      }
    }
  }

  return matched.sort((a, b) => b.timestamp - a.timestamp);
}

export function loadMemoriesPreferences(): MemoriesPreferences {
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return { hiddenPeople: [], hiddenDateRanges: [] };
    const parsed = JSON.parse(raw) as Partial<MemoriesPreferences>;
    return {
      hiddenPeople: Array.isArray(parsed.hiddenPeople) ? parsed.hiddenPeople : [],
      hiddenDateRanges: Array.isArray(parsed.hiddenDateRanges) ? parsed.hiddenDateRanges : [],
    };
  } catch {
    return { hiddenPeople: [], hiddenDateRanges: [] };
  }
}

export function saveMemoriesPreferences(prefs: MemoriesPreferences): void {
  try {
    localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}

function isDateHidden(isoDate: string, ranges: HiddenDateRange[]): boolean {
  for (const r of ranges) {
    if (r.start && r.end && isoDate >= r.start && isoDate <= r.end) {
      return true;
    }
  }
  return false;
}

function isTextMentioningHiddenPerson(text: string, lowerHiddenPeople: string[]): boolean {
  if (lowerHiddenPeople.length === 0 || !text) return false;
  const hay = text.toLowerCase();
  return lowerHiddenPeople.some(name => name.length > 0 && hay.includes(name));
}

export interface MemoriesSources {
  onThisDay?: Record<string, ArchivePost[]> | null;
  commentsOnThisDay?: Record<string, ActivityComment[]> | null;
  friendsData?: FriendsData | null;
  stories?: ArchiveStory[] | null;
  videos?: ArchiveVideo[] | null;
  eventsData?: EventsData | null;
  registrationTimestamp?: number;
}

export function computeDayMemories(
  month: number,
  day: number,
  sources: MemoriesSources,
  prefs: MemoriesPreferences,
  referenceYear = new Date().getFullYear()
): DayMemoriesResult {
  const lowerHiddenPeople = prefs.hiddenPeople
    .map(p => p.trim().toLowerCase())
    .filter(Boolean);
  const ranges = prefs.hiddenDateRanges;

  const byYear = new Map<number, YearMemoryGroup>();
  let hiddenCount = 0;

  const getGroup = (year: number): YearMemoryGroup => {
    let g = byYear.get(year);
    if (!g) {
      g = {
        year,
        yearsAgo: Math.max(0, referenceYear - year),
        posts: [],
        friends: [],
        stories: [],
        videos: [],
        events: [],
        comments: [],
        isJoinAnniversary: false,
      };
      byYear.set(year, g);
    }
    return g;
  };

  // 1. Timeline Posts
  const posts = getLocalPostsForDate(sources.onThisDay, month, day);
  for (const post of posts) {
    const parts = getLocalDateParts(post.timestamp);
    if (!parts) continue;
    if (
      isDateHidden(parts.isoDate, ranges) ||
      isTextMentioningHiddenPerson(`${post.title} ${post.text}`, lowerHiddenPeople)
    ) {
      hiddenCount += 1;
      continue;
    }
    getGroup(parts.year).posts.push(post);
  }

  // 2. Friends Made on This Day
  if (sources.friendsData?.friends) {
    for (const friend of sources.friendsData.friends) {
      const parts = getLocalDateParts(friend.timestamp);
      if (!parts || parts.month !== month || parts.day !== day) continue;
      if (
        isDateHidden(parts.isoDate, ranges) ||
        isTextMentioningHiddenPerson(friend.name, lowerHiddenPeople)
      ) {
        hiddenCount += 1;
        continue;
      }
      getGroup(parts.year).friends.push(friend);
    }
  }

  // 3. Stories from This Day
  if (sources.stories) {
    for (const story of sources.stories) {
      const parts = getLocalDateParts(story.timestamp);
      if (!parts || parts.month !== month || parts.day !== day) continue;
      if (
        isDateHidden(parts.isoDate, ranges) ||
        isTextMentioningHiddenPerson(story.title, lowerHiddenPeople)
      ) {
        hiddenCount += 1;
        continue;
      }
      getGroup(parts.year).stories.push(story);
    }
  }

  // 4. Videos from This Day
  if (sources.videos) {
    for (const video of sources.videos) {
      const parts = getLocalDateParts(video.timestamp);
      if (!parts || parts.month !== month || parts.day !== day) continue;
      if (
        isDateHidden(parts.isoDate, ranges) ||
        isTextMentioningHiddenPerson(`${video.title} ${video.description}`, lowerHiddenPeople)
      ) {
        hiddenCount += 1;
        continue;
      }
      getGroup(parts.year).videos.push(video);
    }
  }

  // 5. Events from This Day (hosted, joined, interested)
  if (sources.eventsData) {
    const eventBuckets: Array<{ status: MemoryEventItem['status']; items: EventItem[] }> = [
      { status: 'hosted', items: sources.eventsData.hosted || [] },
      { status: 'joined', items: sources.eventsData.joined || [] },
      { status: 'interested', items: sources.eventsData.interested || [] },
    ];
    const seenEvents = new Set<string>();
    for (const bucket of eventBuckets) {
      for (const ev of bucket.items) {
        const parts = getLocalDateParts(ev.startTimestamp);
        if (!parts || parts.month !== month || parts.day !== day) continue;
        const dedupeKey = `${ev.name}-${ev.startTimestamp}`;
        if (seenEvents.has(dedupeKey)) continue;
        seenEvents.add(dedupeKey);
        if (
          isDateHidden(parts.isoDate, ranges) ||
          isTextMentioningHiddenPerson(`${ev.name} ${ev.description || ''}`, lowerHiddenPeople)
        ) {
          hiddenCount += 1;
          continue;
        }
        getGroup(parts.year).events.push({ ...ev, status: bucket.status });
      }
    }
  }

  // 6. Comments written on this day
  const dayComments = getLocalCommentsForDate(sources.commentsOnThisDay, month, day);
  for (const comment of dayComments) {
    const parts = getLocalDateParts(comment.timestamp);
    if (!parts) continue;
    if (
      isDateHidden(parts.isoDate, ranges) ||
      isTextMentioningHiddenPerson(`${comment.title} ${comment.text}`, lowerHiddenPeople)
    ) {
      hiddenCount += 1;
      continue;
    }
    getGroup(parts.year).comments.push(comment);
  }

  // 7. Facebook Join Anniversary
  if (sources.registrationTimestamp) {
    const regParts = getLocalDateParts(sources.registrationTimestamp);
    if (regParts && regParts.month === month && regParts.day === day) {
      getGroup(regParts.year).isJoinAnniversary = true;
    }
  }

  const groups = Array.from(byYear.values()).sort((a, b) => b.year - a.year);

  let postsCount = 0;
  let friendsCount = 0;
  let storiesCount = 0;
  let videosCount = 0;
  let eventsCount = 0;
  let commentsCount = 0;
  let milestonesCount = 0;

  for (const g of groups) {
    postsCount += g.posts.length;
    friendsCount += g.friends.length;
    storiesCount += g.stories.length;
    videosCount += g.videos.length;
    eventsCount += g.events.length;
    commentsCount += g.comments.length;
    if (g.isJoinAnniversary) milestonesCount += 1;
  }

  return {
    month,
    day,
    groups,
    counts: {
      total:
        postsCount +
        friendsCount +
        storiesCount +
        videosCount +
        eventsCount +
        commentsCount +
        milestonesCount,
      posts: postsCount,
      friends: friendsCount,
      stories: storiesCount,
      videos: videosCount,
      events: eventsCount,
      comments: commentsCount,
      milestones: milestonesCount,
    },
    hiddenCount,
  };
}

/**
 * Builds a Set of local "MM-DD" keys that contain at least one memory across all loaded sources.
 */
export function buildActiveMemoryDayKeys(sources: MemoriesSources): Set<string> {
  const keys = new Set<string>();

  if (sources.onThisDay) {
    for (const bucket of Object.values(sources.onThisDay)) {
      for (const post of bucket) {
        const parts = getLocalDateParts(post.timestamp);
        if (parts) keys.add(parts.key);
      }
    }
  }

  if (sources.friendsData?.friends) {
    for (const friend of sources.friendsData.friends) {
      const parts = getLocalDateParts(friend.timestamp);
      if (parts) keys.add(parts.key);
    }
  }

  if (sources.stories) {
    for (const story of sources.stories) {
      const parts = getLocalDateParts(story.timestamp);
      if (parts) keys.add(parts.key);
    }
  }

  if (sources.videos) {
    for (const video of sources.videos) {
      const parts = getLocalDateParts(video.timestamp);
      if (parts) keys.add(parts.key);
    }
  }

  if (sources.eventsData) {
    const allEvents = [
      ...(sources.eventsData.hosted || []),
      ...(sources.eventsData.joined || []),
      ...(sources.eventsData.interested || []),
    ];
    for (const ev of allEvents) {
      const parts = getLocalDateParts(ev.startTimestamp);
      if (parts) keys.add(parts.key);
    }
  }

  if (sources.commentsOnThisDay) {
    for (const bucket of Object.values(sources.commentsOnThisDay)) {
      for (const c of bucket) {
        const parts = getLocalDateParts(c.timestamp);
        if (parts) keys.add(parts.key);
      }
    }
  }

  if (sources.registrationTimestamp) {
    const parts = getLocalDateParts(sources.registrationTimestamp);
    if (parts) keys.add(parts.key);
  }

  return keys;
}

export function findAdjacentMemoryDay(
  month: number,
  day: number,
  direction: -1 | 1,
  activeKeys: Set<string>
): { month: number; day: number } | null {
  if (activeKeys.size === 0) return null;
  for (let step = 1; step <= 366; step++) {
    const candidate = shiftMonthDay(month, day, direction * step);
    if (activeKeys.has(formatMonthDayKey(candidate.month, candidate.day))) {
      return candidate;
    }
  }
  return null;
}

export function pickRandomMemoryDay(
  activeKeys: Set<string>,
  excludeKey?: string
): { month: number; day: number } | null {
  const list = Array.from(activeKeys).filter(k => k !== excludeKey);
  if (list.length === 0) return null;
  const chosen = list[Math.floor(Math.random() * list.length)];
  const [mm, dd] = chosen.split('-').map(Number);
  return { month: mm, day: dd };
}

export function computePastWeekMemories(
  month: number,
  day: number,
  sources: MemoriesSources,
  prefs: MemoriesPreferences,
  referenceYear = new Date().getFullYear()
): WeeklyDayBucket[] {
  const buckets: WeeklyDayBucket[] = [];
  for (let offset = 1; offset <= 7; offset++) {
    const target = shiftMonthDay(month, day, -offset);
    const result = computeDayMemories(
      target.month,
      target.day,
      sources,
      prefs,
      referenceYear
    );
    if (result.counts.total > 0) {
      buckets.push({
        month: target.month,
        day: target.day,
        daysAgo: offset,
        result,
      });
    }
  }
  return buckets;
}
