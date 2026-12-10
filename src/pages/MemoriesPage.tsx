import { useMemo, useState } from 'react';
import * as stylex from '@stylexjs/stylex';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Film,
  MapPin,
  MessageSquare,
  PartyPopper,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  UserPlus,
  X,
} from 'lucide-react';
import { Card } from '@astryxdesign/core/Card';
import { Button } from '@astryxdesign/core/Button';
import { Text } from '@astryxdesign/core/Text';
import { Heading } from '@astryxdesign/core/Heading';
import { Stack, HStack, StackItem } from '@astryxdesign/core/Stack';
import { Grid } from '@astryxdesign/core/Grid';
import { Badge } from '@astryxdesign/core/Badge';
import { Divider } from '@astryxdesign/core/Divider';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Selector } from '@astryxdesign/core/Selector';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { TextInput } from '@astryxdesign/core/TextInput';
import { colorVars, radiusVars, shadowVars } from '@astryxdesign/core/theme/tokens.stylex';
import { useAuth } from '../context/AuthContext';
import { useArchiveData } from '../hooks/useArchiveData';
import { emitMemoriesPrefsChanged } from '../hooks/useTodayMemories';
import type {
  ActivityComment,
  ArchivePost,
  ArchiveStory,
  ArchiveVideo,
  EventsData,
  FriendsData,
} from '../types/archive';
import { formatMonthName, formatShortDate } from '../utils/format';
import {
  buildActiveMemoryDayKeys,
  computeDayMemories,
  computePastWeekMemories,
  findAdjacentMemoryDay,
  formatMonthDayKey,
  getDaysInMonth,
  loadMemoriesPreferences,
  pickRandomMemoryDay,
  saveMemoriesPreferences,
  type MemoriesPreferences,
  type YearMemoryGroup,
} from '../utils/memories';
import Avatar from '../components/Avatar';
import PostCard from '../components/PostCard';
import MediaLightbox, { type LightboxItem } from '../components/MediaLightbox';
import { PostSkeleton, EmptyState } from '../components/ui/Skeleton';

type ViewMode = 'day' | 'week';
type CategoryFilter = 'all' | 'posts' | 'friends' | 'media' | 'events' | 'comments';

const styles = stylex.create({
  feedCol: {
    maxWidth: '680px',
    marginInline: 'auto',
    width: '100%',
  },
  heroCard: {
    overflow: 'hidden',
  },
  heroBanner: {
    backgroundColor: colorVars['--color-accent'],
    color: '#FFFFFF',
  },
  heroSubtle: {
    color: 'rgba(255, 255, 255, 0.88)',
  },
  heroHeading: {
    color: '#FFFFFF',
  },
  milestoneCard: {
    backgroundColor: colorVars['--color-accent-muted'],
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: colorVars['--color-accent'],
  },
  milestoneIcon: {
    width: '40px',
    height: '40px',
    borderRadius: radiusVars['--radius-full'],
    backgroundColor: colorVars['--color-accent'],
    color: '#FFFFFF',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  friendCardHeaderIcon: {
    width: '36px',
    height: '36px',
    borderRadius: radiusVars['--radius-full'],
    backgroundColor: colorVars['--color-accent-muted'],
    color: colorVars['--color-accent'],
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  friendPill: {
    paddingBlock: '8px',
    paddingInline: '10px',
    borderRadius: radiusVars['--radius-element'],
    backgroundColor: colorVars['--color-background-muted'],
  },
  storiesStrip: {
    display: 'flex',
    gap: '10px',
    overflowX: 'auto',
    paddingBottom: '4px',
  },
  storyCard: {
    position: 'relative',
    width: '116px',
    height: '196px',
    borderRadius: radiusVars['--radius-page'],
    overflow: 'hidden',
    flexShrink: 0,
    backgroundColor: '#000000',
    boxShadow: shadowVars['--shadow-low'],
    borderWidth: 0,
    padding: 0,
    cursor: 'pointer',
  },
  storyMedia: {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    display: 'block',
  },
  storyScrim: {
    position: 'absolute',
    inset: 0,
    backgroundImage:
      'linear-gradient(to top, rgba(0,0,0,0.78) 0%, transparent 55%, rgba(0,0,0,0.28) 100%)',
  },
  storyBadge: {
    position: 'absolute',
    top: '8px',
    left: '8px',
    paddingBlock: '2px',
    paddingInline: '6px',
    borderRadius: radiusVars['--radius-full'],
    backgroundColor: 'rgba(0,0,0,0.62)',
    color: '#FFFFFF',
    fontSize: '10px',
    fontWeight: 700,
    textTransform: 'uppercase',
    letterSpacing: '0.04em',
  },
  storyCaption: {
    position: 'absolute',
    bottom: '8px',
    left: '8px',
    right: '8px',
    textAlign: 'left',
    fontSize: '11px',
    fontWeight: 600,
    color: '#FFFFFF',
    lineHeight: 1.25,
  },
  eventDateTile: {
    width: '48px',
    height: '48px',
    borderRadius: radiusVars['--radius-element'],
    backgroundColor: colorVars['--color-accent-muted'],
    color: colorVars['--color-accent'],
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  prefChip: {
    paddingBlock: '6px',
    paddingInline: '10px',
    borderRadius: radiusVars['--radius-element'],
    backgroundColor: colorVars['--color-background-muted'],
  },
  commentBubble: {
    paddingBlock: '8px',
    paddingInline: '12px',
    borderRadius: radiusVars['--radius-element'],
    backgroundColor: colorVars['--color-background-muted'],
  },
});

function formatYearsAgo(yearsAgo: number): string {
  if (yearsAgo <= 0) return 'This year';
  return `${yearsAgo} ${yearsAgo === 1 ? 'year' : 'years'} ago`;
}

function summarizeCounts(counts: {
  posts: number;
  friends: number;
  stories: number;
  videos: number;
  events: number;
  comments: number;
  milestones: number;
}): string {
  const parts: string[] = [];
  if (counts.posts > 0) parts.push(`${counts.posts} ${counts.posts === 1 ? 'post' : 'posts'}`);
  if (counts.friends > 0)
    parts.push(`${counts.friends} ${counts.friends === 1 ? 'friend' : 'friends'}`);
  const mediaTotal = counts.stories + counts.videos;
  if (mediaTotal > 0)
    parts.push(`${mediaTotal} ${mediaTotal === 1 ? 'story/video' : 'stories & videos'}`);
  if (counts.events > 0)
    parts.push(`${counts.events} ${counts.events === 1 ? 'event' : 'events'}`);
  if (counts.comments > 0)
    parts.push(`${counts.comments} ${counts.comments === 1 ? 'comment' : 'comments'}`);
  if (counts.milestones > 0) parts.push('join anniversary');
  return parts.join(' · ');
}

interface YearGroupSectionProps {
  group: YearMemoryGroup;
  category: CategoryFilter;
  onOpenLightbox: (items: LightboxItem[], index: number) => void;
}

function YearGroupSection({ group, category, onOpenLightbox }: YearGroupSectionProps) {
  const [showAllFriends, setShowAllFriends] = useState(false);
  const [showAllComments, setShowAllComments] = useState(false);

  const showPosts = category === 'all' || category === 'posts';
  const showFriends = category === 'all' || category === 'friends';
  const showMedia = category === 'all' || category === 'media';
  const showEvents = category === 'all' || category === 'events';
  const showComments = category === 'all' || category === 'comments';

  const visiblePosts = showPosts ? group.posts : [];
  const visibleFriends = showFriends ? group.friends : [];
  const visibleStories = showMedia ? group.stories : [];
  const visibleVideos = showMedia ? group.videos : [];
  const visibleEvents = showEvents ? group.events : [];
  const visibleComments = showComments ? group.comments : [];
  const showMilestone = category === 'all' && group.isJoinAnniversary;

  const hasContent =
    showMilestone ||
    visiblePosts.length > 0 ||
    visibleFriends.length > 0 ||
    visibleStories.length > 0 ||
    visibleVideos.length > 0 ||
    visibleEvents.length > 0 ||
    visibleComments.length > 0;

  if (!hasContent) return null;

  const mediaLightboxItems: LightboxItem[] = [
    ...visibleStories.map(s => ({
      uri: s.uri,
      type: s.type,
      caption: s.title || `Story from ${formatShortDate(s.timestamp)}`,
      timestamp: s.timestamp,
    })),
    ...visibleVideos.map(v => ({
      uri: v.uri,
      type: 'video' as const,
      caption: v.title || v.description || `Video from ${formatShortDate(v.timestamp)}`,
      timestamp: v.timestamp,
    })),
  ];

  const displayedFriends = showAllFriends ? visibleFriends : visibleFriends.slice(0, 6);

  return (
    <Stack gap={3}>
      <HStack vAlign="center" hAlign="between" paddingInline={1}>
        <HStack gap={2} vAlign="center">
          <Heading level={3} color="accent">
            {group.year}
          </Heading>
          <Text size="sm" weight="semibold" color="secondary">
            · {formatYearsAgo(group.yearsAgo)}
          </Text>
        </HStack>
      </HStack>

      {showMilestone && (
        <Card padding={4} elevation="low" xstyle={styles.milestoneCard}>
          <HStack gap={3} vAlign="center">
            <Stack xstyle={styles.milestoneIcon}>
              <PartyPopper size={20} />
            </Stack>
            <Stack gap={0.5}>
              <Text size="lg" weight="bold" color="primary">
                Facebook Join Anniversary
              </Text>
              <Text size="sm" color="secondary">
                You joined Facebook on this day in {group.year}
                {group.yearsAgo > 0 ? ` — ${formatYearsAgo(group.yearsAgo)}!` : '!'}
              </Text>
            </Stack>
          </HStack>
        </Card>
      )}

      {visibleFriends.length > 0 && (
        <Card padding={4} elevation="low">
          <Stack gap={3}>
            <HStack gap={3} vAlign="center">
              <Stack xstyle={styles.friendCardHeaderIcon}>
                <UserPlus size={18} />
              </Stack>
              <Stack gap={0.5}>
                <Text size="sm" weight="bold" color="primary">
                  {visibleFriends.length === 1
                    ? `You became friends with ${visibleFriends[0].name}`
                    : `You became friends with ${visibleFriends[0].name} and ${visibleFriends.length - 1} ${visibleFriends.length - 1 === 1 ? 'other' : 'others'}`}
                </Text>
                <Text size="xsm" color="secondary">
                  Friendship anniversary · {formatYearsAgo(group.yearsAgo)}
                </Text>
              </Stack>
            </HStack>

            <Grid columns={{ minWidth: 180, max: 2 }} gap={2}>
              {displayedFriends.map(friend => (
                <HStack
                  key={`${friend.name}-${friend.timestamp}`}
                  gap={2}
                  vAlign="center"
                  xstyle={styles.friendPill}
                >
                  <Avatar name={friend.name} size="sm" />
                  <StackItem size="fill">
                    <Text size="sm" weight="medium" color="primary" maxLines={1}>
                      {friend.name}
                    </Text>
                  </StackItem>
                </HStack>
              ))}
            </Grid>

            {visibleFriends.length > 6 && (
              <HStack hAlign="start">
                <Button
                  size="sm"
                  variant="ghost"
                  label={
                    showAllFriends
                      ? 'Show fewer'
                      : `Show all ${visibleFriends.length} friends`
                  }
                  onClick={() => setShowAllFriends(v => !v)}
                />
              </HStack>
            )}
          </Stack>
        </Card>
      )}

      {mediaLightboxItems.length > 0 && (
        <Card padding={4} elevation="low">
          <Stack gap={3}>
            <HStack gap={2} vAlign="center">
              {visibleStories.length > 0 ? (
                <Sparkles size={16} color="var(--color-accent)" />
              ) : (
                <Film size={16} color="var(--color-accent)" />
              )}
              <Text size="sm" weight="bold" color="primary">
                {visibleStories.length > 0 && visibleVideos.length > 0
                  ? `Stories & Videos from ${group.year}`
                  : visibleStories.length > 0
                    ? `Stories from ${group.year}`
                    : `Videos from ${group.year}`}
              </Text>
              <Text size="xsm" color="secondary">
                ({mediaLightboxItems.length})
              </Text>
            </HStack>

            <HStack gap={2} xstyle={styles.storiesStrip} data-hide-scrollbar="">
              {mediaLightboxItems.map((item, idx) => (
                <button
                  key={`${item.uri}-${idx}`}
                  type="button"
                  onClick={() => onOpenLightbox(mediaLightboxItems, idx)}
                  {...stylex.props(styles.storyCard)}
                >
                  {item.type === 'video' ? (
                    <video
                      src={item.uri}
                      muted
                      preload="metadata"
                      {...stylex.props(styles.storyMedia)}
                    />
                  ) : (
                    <img
                      src={item.uri}
                      alt={item.caption || 'Memory'}
                      loading="lazy"
                      {...stylex.props(styles.storyMedia)}
                    />
                  )}
                  <Stack xstyle={styles.storyScrim} />
                  <Text xstyle={styles.storyBadge}>
                    {idx < visibleStories.length ? 'Story' : 'Video'}
                  </Text>
                  <Text xstyle={styles.storyCaption} maxLines={2}>
                    {item.caption || formatShortDate(item.timestamp || 0)}
                  </Text>
                </button>
              ))}
            </HStack>
          </Stack>
        </Card>
      )}

      {visibleEvents.length > 0 && (
        <Card padding={4} elevation="low">
          <Stack gap={3}>
            <HStack gap={2} vAlign="center">
              <Calendar size={16} color="var(--color-accent)" />
              <Text size="sm" weight="bold" color="primary">
                Events on this day in {group.year}
              </Text>
            </HStack>
            <Stack gap={2}>
              {visibleEvents.map(ev => (
                <HStack key={`${ev.name}-${ev.startTimestamp}`} gap={3} vAlign="center">
                  <Stack xstyle={styles.eventDateTile}>
                    <Calendar size={18} />
                  </Stack>
                  <StackItem size="fill">
                    <Stack gap={0.5}>
                      <HStack gap={2} vAlign="center" wrap="wrap">
                        <Text size="sm" weight="semibold" color="primary">
                          {ev.name}
                        </Text>
                        <Badge
                          variant={ev.status === 'hosted' ? 'blue' : 'neutral'}
                          label={
                            ev.status === 'hosted'
                              ? 'Hosted'
                              : ev.status === 'joined'
                                ? 'Went'
                                : 'Interested'
                          }
                        />
                      </HStack>
                      {ev.place && (
                        <HStack gap={1} vAlign="center">
                          <MapPin size={12} color="var(--color-icon-secondary)" />
                          <Text size="xsm" color="secondary">
                            {ev.place}
                          </Text>
                        </HStack>
                      )}
                    </Stack>
                  </StackItem>
                </HStack>
              ))}
            </Stack>
          </Stack>
        </Card>
      )}

      {visiblePosts.map(post => (
        <PostCard key={post.id} post={post} onOpenLightbox={onOpenLightbox} />
      ))}

      {visibleComments.length > 0 && (
        <Card padding={4} elevation="low">
          <Stack gap={3}>
            <HStack gap={2} vAlign="center">
              <MessageSquare size={16} color="var(--color-accent)" />
              <Text size="sm" weight="bold" color="primary">
                Comments you wrote on this day in {group.year}
              </Text>
              <Text size="xsm" color="secondary">
                ({visibleComments.length})
              </Text>
            </HStack>
            <Stack gap={2}>
              {(showAllComments ? visibleComments : visibleComments.slice(0, 4)).map(comment => (
                <Stack key={comment.id} gap={1} xstyle={styles.commentBubble}>
                  <Text size="2xs" weight="semibold" color="secondary">
                    {comment.title}
                  </Text>
                  {comment.text && (
                    <Text size="sm" color="primary">
                      {comment.text}
                    </Text>
                  )}
                </Stack>
              ))}
            </Stack>
            {visibleComments.length > 4 && (
              <HStack hAlign="start">
                <Button
                  size="sm"
                  variant="ghost"
                  label={
                    showAllComments
                      ? 'Show fewer'
                      : `Show all ${visibleComments.length} comments`
                  }
                  onClick={() => setShowAllComments(v => !v)}
                />
              </HStack>
            )}
          </Stack>
        </Card>
      )}
    </Stack>
  );
}

export default function MemoriesPage() {
  const { manifest } = useAuth();
  const now = useMemo(() => new Date(), []);
  const todayMonth = now.getMonth() + 1;
  const todayDay = now.getDate();
  const currentYear = now.getFullYear();

  const [viewMode, setViewMode] = useState<ViewMode>('day');
  const [month, setMonth] = useState(todayMonth);
  const [day, setDay] = useState(todayDay);
  const [category, setCategory] = useState<CategoryFilter>('all');
  const [lightbox, setLightbox] = useState<{ items: LightboxItem[]; index: number } | null>(null);

  // Preferences state (persisted to localStorage)
  const [prefs, setPrefs] = useState<MemoriesPreferences>(() => loadMemoriesPreferences());
  const [prefsOpen, setPrefsOpen] = useState(false);
  const [personInput, setPersonInput] = useState('');
  const [rangeStart, setRangeStart] = useState('');
  const [rangeEnd, setRangeEnd] = useState('');
  const [rangeLabel, setRangeLabel] = useState('');

  // Load all timestamped archive sources
  const { data: onThisDay, loading: postsLoading } = useArchiveData<Record<string, ArchivePost[]>>(
    'posts/on-this-day.json'
  );
  const { data: commentsOnThisDay } = useArchiveData<Record<string, ActivityComment[]>>(
    'activity/comments-on-this-day.json'
  );
  const { data: friendsData, loading: friendsLoading } =
    useArchiveData<FriendsData>('friends/index.json');
  const { data: stories, loading: storiesLoading } =
    useArchiveData<ArchiveStory[]>('media/stories.json');
  const { data: videos, loading: videosLoading } =
    useArchiveData<ArchiveVideo[]>('media/videos.json');
  const { data: eventsData, loading: eventsLoading } =
    useArchiveData<EventsData>('events/index.json');

  const sources = useMemo(
    () => ({
      onThisDay,
      commentsOnThisDay,
      friendsData,
      stories,
      videos,
      eventsData,
      registrationTimestamp: manifest?.profile.registrationTimestamp,
    }),
    [
      onThisDay,
      commentsOnThisDay,
      friendsData,
      stories,
      videos,
      eventsData,
      manifest?.profile.registrationTimestamp,
    ]
  );

  const activeDayKeys = useMemo(() => buildActiveMemoryDayKeys(sources), [sources]);

  const dayMemories = useMemo(
    () => computeDayMemories(month, day, sources, prefs, currentYear),
    [month, day, sources, prefs, currentYear]
  );

  const weeklyMemories = useMemo(
    () =>
      viewMode === 'week'
        ? computePastWeekMemories(todayMonth, todayDay, sources, prefs, currentYear)
        : [],
    [viewMode, todayMonth, todayDay, sources, prefs, currentYear]
  );

  const initialLoading =
    postsLoading && friendsLoading && storiesLoading && videosLoading && eventsLoading;

  const isToday = month === todayMonth && day === todayDay;
  const activePrefsCount = prefs.hiddenPeople.length + prefs.hiddenDateRanges.length;

  const updatePrefs = (next: MemoriesPreferences) => {
    setPrefs(next);
    saveMemoriesPreferences(next);
    emitMemoriesPrefsChanged();
  };

  const handleAddHiddenPerson = () => {
    const trimmed = personInput.trim();
    if (!trimmed) return;
    if (prefs.hiddenPeople.some(p => p.toLowerCase() === trimmed.toLowerCase())) {
      setPersonInput('');
      return;
    }
    updatePrefs({
      ...prefs,
      hiddenPeople: [...prefs.hiddenPeople, trimmed],
    });
    setPersonInput('');
  };

  const handleRemoveHiddenPerson = (name: string) => {
    updatePrefs({
      ...prefs,
      hiddenPeople: prefs.hiddenPeople.filter(p => p !== name),
    });
  };

  const handleAddHiddenRange = () => {
    const start = rangeStart.trim();
    const end = rangeEnd.trim() || start;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(start) || !/^\d{4}-\d{2}-\d{2}$/.test(end)) return;
    const [orderedStart, orderedEnd] = start <= end ? [start, end] : [end, start];
    updatePrefs({
      ...prefs,
      hiddenDateRanges: [
        ...prefs.hiddenDateRanges,
        {
          id: `${orderedStart}_${orderedEnd}_${Date.now()}`,
          start: orderedStart,
          end: orderedEnd,
          label: rangeLabel.trim() || undefined,
        },
      ],
    });
    setRangeStart('');
    setRangeEnd('');
    setRangeLabel('');
  };

  const handleRemoveHiddenRange = (id: string) => {
    updatePrefs({
      ...prefs,
      hiddenDateRanges: prefs.hiddenDateRanges.filter(r => r.id !== id),
    });
  };

  const handleMonthChange = (val: string | null) => {
    if (!val) return;
    const nextMonth = Number(val);
    const maxDay = getDaysInMonth(nextMonth);
    setMonth(nextMonth);
    if (day > maxDay) setDay(maxDay);
    setCategory('all');
  };

  const handleDayChange = (val: string | null) => {
    if (!val) return;
    setDay(Number(val));
    setCategory('all');
  };

  const jumpAdjacent = (dir: -1 | 1) => {
    const target = findAdjacentMemoryDay(month, day, dir, activeDayKeys);
    if (target) {
      setMonth(target.month);
      setDay(target.day);
      setCategory('all');
      setViewMode('day');
    }
  };

  const jumpRandom = () => {
    const target = pickRandomMemoryDay(activeDayKeys, formatMonthDayKey(month, day));
    if (target) {
      setMonth(target.month);
      setDay(target.day);
      setCategory('all');
      setViewMode('day');
    }
  };

  const jumpToday = () => {
    setMonth(todayMonth);
    setDay(todayDay);
    setCategory('all');
    setViewMode('day');
  };

  const monthOptions = useMemo(
    () =>
      Array.from({ length: 12 }, (_, i) => ({
        value: String(i + 1),
        label: formatMonthName(i + 1),
      })),
    []
  );

  const dayOptions = useMemo(
    () =>
      Array.from({ length: getDaysInMonth(month) }, (_, i) => ({
        value: String(i + 1),
        label: String(i + 1),
      })),
    [month]
  );

  const availableCategories = useMemo(() => {
    const list: Array<{ value: CategoryFilter; label: string }> = [
      { value: 'all', label: `All (${dayMemories.counts.total})` },
    ];
    if (dayMemories.counts.posts > 0) {
      list.push({ value: 'posts', label: `Posts (${dayMemories.counts.posts})` });
    }
    if (dayMemories.counts.friends > 0) {
      list.push({ value: 'friends', label: `Friends (${dayMemories.counts.friends})` });
    }
    const mediaCount = dayMemories.counts.stories + dayMemories.counts.videos;
    if (mediaCount > 0) {
      list.push({ value: 'media', label: `Stories & Videos (${mediaCount})` });
    }
    if (dayMemories.counts.events > 0) {
      list.push({ value: 'events', label: `Events (${dayMemories.counts.events})` });
    }
    if (dayMemories.counts.comments > 0) {
      list.push({ value: 'comments', label: `Comments (${dayMemories.counts.comments})` });
    }
    return list;
  }, [dayMemories.counts]);

  const summaryLine =
    dayMemories.counts.total > 0
      ? summarizeCounts(dayMemories.counts)
      : 'No memories on this date';

  return (
    <Stack gap={4} xstyle={styles.feedCol}>
      {/* Hero Header Card */}
      <Card padding={0} elevation="low" xstyle={styles.heroCard}>
        <Stack gap={1.5} padding={5} xstyle={styles.heroBanner}>
          <HStack hAlign="between" vAlign="center" wrap="wrap" gap={2}>
            <HStack gap={1.5} vAlign="center">
              <Clock size={15} />
              <Text size="xsm" weight="bold" xstyle={styles.heroSubtle}>
                {viewMode === 'day'
                  ? isToday
                    ? 'ON THIS DAY · TODAY'
                    : 'ON THIS DAY'
                  : 'MEMORIES YOU MAY HAVE MISSED'}
              </Text>
            </HStack>
            <Text size="xsm" weight="medium" xstyle={styles.heroSubtle}>
              {activeDayKeys.size} days with memories across your archive
            </Text>
          </HStack>

          <Heading level={1} xstyle={styles.heroHeading}>
            {viewMode === 'day' ? `${formatMonthName(month)} ${day}` : 'Past 7 Days'}
          </Heading>

          <Text size="sm" xstyle={styles.heroSubtle}>
            {viewMode === 'day'
              ? summaryLine
              : `${weeklyMemories.reduce((acc, b) => acc + b.result.counts.total, 0)} memories across ${weeklyMemories.length} recent ${weeklyMemories.length === 1 ? 'day' : 'days'}`}
          </Text>
        </Stack>

        <Stack gap={3} padding={4}>
          <HStack hAlign="between" vAlign="center" wrap="wrap" gap={2}>
            <SegmentedControl
              value={viewMode}
              onChange={v => setViewMode(v as ViewMode)}
              label="Memories view mode"
              size="sm"
            >
              <SegmentedControlItem value="day" label="On This Day" />
              <SegmentedControlItem value="week" label="This Week" />
            </SegmentedControl>

            <HStack gap={2} vAlign="center" wrap="wrap">
              <Button
                size="sm"
                variant="secondary"
                icon={<Shuffle size={14} />}
                label="Random"
                onClick={jumpRandom}
                isDisabled={activeDayKeys.size === 0}
              />
              <Button
                size="sm"
                variant={activePrefsCount > 0 ? 'primary' : 'secondary'}
                icon={<SlidersHorizontal size={14} />}
                label="Preferences"
                endContent={
                  activePrefsCount > 0 ? (
                    <Badge variant="neutral" label={activePrefsCount} />
                  ) : undefined
                }
                onClick={() => setPrefsOpen(true)}
              />
            </HStack>
          </HStack>

          {viewMode === 'day' && (
            <>
              <Divider />
              <HStack gap={2} vAlign="center" wrap="wrap" hAlign="between">
                <HStack gap={2} vAlign="center" wrap="wrap">
                  <Selector
                    label="Month"
                    isLabelHidden
                    size="sm"
                    variant="secondary"
                    options={monthOptions}
                    value={String(month)}
                    onChange={handleMonthChange}
                  />
                  <Selector
                    label="Day"
                    isLabelHidden
                    size="sm"
                    variant="secondary"
                    options={dayOptions}
                    value={String(day)}
                    onChange={handleDayChange}
                  />
                  {!isToday && (
                    <Button size="sm" variant="ghost" label="Today" onClick={jumpToday} />
                  )}
                </HStack>

                <HStack gap={1.5} vAlign="center">
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={<ChevronLeft size={16} />}
                    label="Previous day with memories"
                    isIconOnly
                    tooltip="Previous day with memories"
                    onClick={() => jumpAdjacent(-1)}
                    isDisabled={activeDayKeys.size === 0}
                  />
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={<ChevronRight size={16} />}
                    label="Next day with memories"
                    isIconOnly
                    tooltip="Next day with memories"
                    onClick={() => jumpAdjacent(1)}
                    isDisabled={activeDayKeys.size === 0}
                  />
                </HStack>
              </HStack>

              {availableCategories.length > 2 && (
                <HStack gap={1.5} wrap="wrap">
                  {availableCategories.map(cat => (
                    <Button
                      key={cat.value}
                      size="sm"
                      variant={category === cat.value ? 'primary' : 'secondary'}
                      label={cat.label}
                      onClick={() => setCategory(cat.value)}
                    />
                  ))}
                </HStack>
              )}
            </>
          )}
        </Stack>
      </Card>

      {/* Hidden items notice */}
      {viewMode === 'day' && dayMemories.hiddenCount > 0 && (
        <Card padding={3} elevation="low">
          <HStack hAlign="between" vAlign="center" gap={2}>
            <Text size="xsm" color="secondary">
              {dayMemories.hiddenCount}{' '}
              {dayMemories.hiddenCount === 1 ? 'memory is' : 'memories are'} hidden by your
              preferences.
            </Text>
            <Button
              size="sm"
              variant="ghost"
              label="Manage"
              onClick={() => setPrefsOpen(true)}
            />
          </HStack>
        </Card>
      )}

      {/* Main Content */}
      {initialLoading ? (
        <PostSkeleton count={2} />
      ) : viewMode === 'week' ? (
        weeklyMemories.length === 0 ? (
          <EmptyState
            icon={<Clock size={24} />}
            title="No memories in the past 7 days"
            description="Try jumping to a random memory day to explore highlights from your archive."
            action={
              <Button
                variant="primary"
                icon={<Shuffle size={15} />}
                label="Explore a Random Day"
                onClick={jumpRandom}
              />
            }
          />
        ) : (
          <Stack gap={4}>
            {weeklyMemories.map(bucket => (
              <Card key={`${bucket.month}-${bucket.day}`} padding={4} elevation="low">
                <Stack gap={3}>
                  <HStack hAlign="between" vAlign="center" wrap="wrap" gap={2}>
                    <Stack gap={0.5}>
                      <Heading level={3}>
                        {formatMonthName(bucket.month)} {bucket.day}
                      </Heading>
                      <Text size="xsm" color="secondary">
                        {bucket.daysAgo === 1 ? 'Yesterday' : `${bucket.daysAgo} days ago`} ·{' '}
                        {summarizeCounts(bucket.result.counts)}
                      </Text>
                    </Stack>
                    <Button
                      size="sm"
                      variant="secondary"
                      label="Open Day"
                      onClick={() => {
                        setMonth(bucket.month);
                        setDay(bucket.day);
                        setCategory('all');
                        setViewMode('day');
                      }}
                    />
                  </HStack>

                  {bucket.result.groups[0]?.posts[0] && (
                    <PostCard
                      post={bucket.result.groups[0].posts[0]}
                      onOpenLightbox={(items, index) => setLightbox({ items, index })}
                    />
                  )}
                </Stack>
              </Card>
            ))}
          </Stack>
        )
      ) : dayMemories.counts.total === 0 ? (
        <EmptyState
          icon={<Clock size={24} />}
          title={`No memories on ${formatMonthName(month)} ${day}`}
          description="Jump to the next date with memories, try a random day, or check what you may have missed this week."
          action={
            <HStack gap={2} wrap="wrap" hAlign="center">
              <Button
                variant="primary"
                icon={<ChevronRight size={15} />}
                label="Next Memory Day"
                onClick={() => jumpAdjacent(1)}
                isDisabled={activeDayKeys.size === 0}
              />
              <Button
                variant="secondary"
                icon={<Shuffle size={15} />}
                label="Random Day"
                onClick={jumpRandom}
                isDisabled={activeDayKeys.size === 0}
              />
              <Button
                variant="ghost"
                label="View This Week"
                onClick={() => setViewMode('week')}
              />
            </HStack>
          }
        />
      ) : (
        <Stack gap={5}>
          {dayMemories.groups.map(group => (
            <YearGroupSection
              key={group.year}
              group={group}
              category={category}
              onOpenLightbox={(items, index) => setLightbox({ items, index })}
            />
          ))}
        </Stack>
      )}

      {/* Memories Preferences Dialog */}
      <Dialog isOpen={prefsOpen} onOpenChange={setPrefsOpen} width={520} padding={0}>
        <DialogHeader
          title="Memories Preferences"
          subtitle="Hide specific people or date ranges from your Memories feed."
          onOpenChange={setPrefsOpen}
        />
        <Stack gap={5} padding={4}>
          {/* Hide People */}
          <Stack gap={2}>
            <Heading level={4}>Hide People</Heading>
            <Text size="xsm" color="secondary">
              Friend anniversaries and posts mentioning these names will be hidden.
            </Text>
            <HStack gap={2} vAlign="end">
              <StackItem size="fill">
                <TextInput
                  label="Person name"
                  isLabelHidden
                  placeholder="Enter a name to hide..."
                  value={personInput}
                  onChange={setPersonInput}
                  onEnter={handleAddHiddenPerson}
                  size="sm"
                />
              </StackItem>
              <Button
                size="sm"
                variant="primary"
                label="Hide"
                onClick={handleAddHiddenPerson}
                isDisabled={!personInput.trim()}
              />
            </HStack>
            {prefs.hiddenPeople.length > 0 && (
              <HStack gap={1.5} wrap="wrap">
                {prefs.hiddenPeople.map(name => (
                  <HStack key={name} gap={1.5} vAlign="center" xstyle={styles.prefChip}>
                    <Text size="xsm" weight="medium">
                      {name}
                    </Text>
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={<X size={12} />}
                      label={`Unhide ${name}`}
                      isIconOnly
                      onClick={() => handleRemoveHiddenPerson(name)}
                    />
                  </HStack>
                ))}
              </HStack>
            )}
          </Stack>

          <Divider />

          {/* Hide Date Ranges */}
          <Stack gap={2}>
            <Heading level={4}>Hide Date Ranges</Heading>
            <Text size="xsm" color="secondary">
              Exclude memories between two dates (YYYY-MM-DD).
            </Text>
            <Grid columns={{ minWidth: 160, max: 2 }} gap={2}>
              <TextInput
                label="Start date"
                placeholder="2016-01-01"
                value={rangeStart}
                onChange={setRangeStart}
                size="sm"
              />
              <TextInput
                label="End date"
                placeholder="2016-12-31"
                value={rangeEnd}
                onChange={setRangeEnd}
                size="sm"
              />
            </Grid>
            <HStack gap={2} vAlign="end">
              <StackItem size="fill">
                <TextInput
                  label="Optional label"
                  isLabelHidden
                  placeholder="Optional label (e.g. Old job)"
                  value={rangeLabel}
                  onChange={setRangeLabel}
                  onEnter={handleAddHiddenRange}
                  size="sm"
                />
              </StackItem>
              <Button
                size="sm"
                variant="primary"
                label="Add Range"
                onClick={handleAddHiddenRange}
                isDisabled={!/^\d{4}-\d{2}-\d{2}$/.test(rangeStart.trim())}
              />
            </HStack>
            {prefs.hiddenDateRanges.length > 0 && (
              <Stack gap={1.5}>
                {prefs.hiddenDateRanges.map(range => (
                  <HStack
                    key={range.id}
                    hAlign="between"
                    vAlign="center"
                    xstyle={styles.prefChip}
                  >
                    <Stack gap={0.5}>
                      <Text size="xsm" weight="semibold">
                        {range.start} → {range.end}
                      </Text>
                      {range.label && (
                        <Text size="2xs" color="secondary">
                          {range.label}
                        </Text>
                      )}
                    </Stack>
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={<X size={14} />}
                      label="Remove date range"
                      isIconOnly
                      onClick={() => handleRemoveHiddenRange(range.id)}
                    />
                  </HStack>
                ))}
              </Stack>
            )}
          </Stack>

          {activePrefsCount > 0 && (
            <>
              <Divider />
              <HStack hAlign="end">
                <Button
                  size="sm"
                  variant="destructive"
                  label="Clear All Hidden Filters"
                  onClick={() => updatePrefs({ hiddenPeople: [], hiddenDateRanges: [] })}
                />
              </HStack>
            </>
          )}
        </Stack>
      </Dialog>

      {lightbox && (
        <MediaLightbox
          items={lightbox.items}
          index={lightbox.index}
          onChangeIndex={index => setLightbox(prev => (prev ? { ...prev, index } : null))}
          onClose={() => setLightbox(null)}
        />
      )}
    </Stack>
  );
}
