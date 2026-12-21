import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import * as stylex from '@stylexjs/stylex';
import {
  SlidersHorizontal,
  Sparkles,
  ArrowUpDown,
  Image as ImageIcon,
  FileText,
  Clock,
  X,
} from 'lucide-react';
import { Card } from '@astryxdesign/core/Card';
import { Button } from '@astryxdesign/core/Button';
import { Spinner } from '@astryxdesign/core/Spinner';
import { Text } from '@astryxdesign/core/Text';
import { colorVars, radiusVars, shadowVars } from '@astryxdesign/core/theme/tokens.stylex';
import { useAuth } from '../context/AuthContext';
import { useArchiveData, fetchArchiveJson } from '../hooks/useArchiveData';
import { useUserPosts } from '../hooks/useUserPosts';
import { useTodayMemories } from '../hooks/useTodayMemories';
import type { ArchivePost, ArchiveStory } from '../types/archive';
import { formatMonthName, formatShortDate, formatCount } from '../utils/format';
import Avatar from '../components/Avatar';
import PostCard from '../components/PostCard';
import PostComposer from '../components/PostComposer';
import BottomSheet from '../components/ui/BottomSheet';
import MediaLightbox, { type LightboxItem } from '../components/MediaLightbox';
import { PostSkeleton, EmptyState } from '../components/ui/Skeleton';

const PAGE_SIZE = 15;

const styles = stylex.create({
  feedCol: {
    maxWidth: '680px',
    marginInline: 'auto',
  },
  storiesSection: {
    marginBottom: {
      default: '0px',
      '@media (min-width: 768px)': '16px',
    },
    backgroundColor: {
      default: colorVars['--color-background-surface'],
      '@media (min-width: 768px)': 'transparent',
    },
    paddingBlock: {
      default: '10px',
      '@media (min-width: 768px)': '0px',
    },
    borderBottomWidth: {
      default: '6px',
      '@media (min-width: 768px)': '0px',
    },
    borderBottomStyle: 'solid',
    borderBottomColor: colorVars['--color-background-body'],
  },
  storiesHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: '8px',
    paddingInline: {
      default: '12px',
      '@media (min-width: 768px)': '4px',
    },
  },
  storiesTitle: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
  },
  accentLink: {
    fontSize: '12px',
    fontWeight: 600,
    color: colorVars['--color-text-accent'],
    textDecoration: {
      default: 'none',
      ':hover': 'underline',
    },
  },
  storiesStrip: {
    display: 'flex',
    gap: '8px',
    overflowX: 'auto',
    paddingInline: {
      default: '12px',
      '@media (min-width: 768px)': '0px',
    },
    paddingBottom: '4px',
  },
  storyCard: {
    position: 'relative',
    width: '112px',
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
      'linear-gradient(to top, rgba(0,0,0,0.75) 0%, transparent 55%, rgba(0,0,0,0.28) 100%)',
  },
  storyAvatarRing: {
    position: 'absolute',
    top: '10px',
    left: '10px',
    borderRadius: radiusVars['--radius-full'],
    borderWidth: '2px',
    borderStyle: 'solid',
    borderColor: colorVars['--color-accent'],
    padding: '2px',
    backgroundColor: colorVars['--color-background-surface'],
    display: 'flex',
  },
  storyDate: {
    position: 'absolute',
    bottom: '8px',
    left: '8px',
    right: '8px',
    textAlign: 'left',
    fontSize: '11px',
    fontWeight: 600,
    color: '#FFFFFF',
    lineHeight: 1.2,
  },
  filterBarCard: {
    marginBottom: {
      default: '0px',
      '@media (min-width: 768px)': '16px',
    },
    borderRadius: {
      default: '0px',
      '@media (min-width: 768px)': radiusVars['--radius-element'],
    },
    boxShadow: {
      default: 'none',
      '@media (min-width: 768px)': shadowVars['--shadow-low'],
    },
    borderBottomWidth: {
      default: '1px',
      '@media (min-width: 768px)': '0px',
    },
    borderBottomStyle: 'solid',
    borderBottomColor: colorVars['--color-border'],
  },
  filterTopBar: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '10px',
    flexWrap: 'wrap',
  },
  filterTitleGroup: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    flexWrap: 'wrap',
  },
  activeFilterChip: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '5px',
    paddingBlock: '4px',
    paddingInline: '10px',
    borderRadius: radiusVars['--radius-full'],
    backgroundColor: colorVars['--color-accent-muted'],
    color: colorVars['--color-text-accent'],
    fontSize: '12px',
    fontWeight: 600,
  },
  filterActions: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  filterDrawer: {
    marginTop: '12px',
    paddingTop: '12px',
    borderTopWidth: '1px',
    borderTopStyle: 'solid',
    borderTopColor: colorVars['--color-border'],
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
  },
  filterRowControls: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '8px',
    flexWrap: 'wrap',
  },
  pillRow: {
    display: 'flex',
    gap: '6px',
    overflowX: 'auto',
    paddingBottom: '2px',
  },
  monthRow: {
    display: 'flex',
    gap: '6px',
    overflowX: 'auto',
    paddingTop: '10px',
    borderTopWidth: '1px',
    borderTopStyle: 'solid',
    borderTopColor: colorVars['--color-border'],
  },
  pill: {
    paddingBlock: '7px',
    paddingInline: '14px',
    borderRadius: radiusVars['--radius-full'],
    borderWidth: 0,
    fontSize: '13px',
    fontWeight: 600,
    lineHeight: 1.25,
    flexShrink: 0,
    cursor: 'pointer',
    backgroundColor: {
      default: colorVars['--color-background-muted'],
      ':hover': colorVars['--color-neutral'],
    },
    color: colorVars['--color-text-primary'],
    transitionProperty: 'background-color, color',
    transitionDuration: '120ms',
  },
  pillActive: {
    backgroundColor: {
      default: colorVars['--color-accent-muted'],
      ':hover': colorVars['--color-accent-muted'],
    },
    color: colorVars['--color-text-accent'],
  },
  memoryCard: {
    marginBottom: {
      default: '0px',
      '@media (min-width: 768px)': '16px',
    },
    borderRadius: {
      default: '0px',
      '@media (min-width: 768px)': radiusVars['--radius-element'],
    },
    boxShadow: {
      default: 'none',
      '@media (min-width: 768px)': shadowVars['--shadow-low'],
    },
    borderBottomWidth: {
      default: '6px',
      '@media (min-width: 768px)': '0px',
    },
    borderBottomStyle: 'solid',
    borderBottomColor: colorVars['--color-background-body'],
  },
  memoryRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '12px',
  },
  memoryLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    minWidth: 0,
    flex: 1,
    textDecoration: 'none',
  },
  memoryThumb: {
    width: '52px',
    height: '52px',
    borderRadius: radiusVars['--radius-element'],
    objectFit: 'cover',
    flexShrink: 0,
  },
  memoryIconBox: {
    width: '44px',
    height: '44px',
    borderRadius: radiusVars['--radius-full'],
    backgroundColor: colorVars['--color-accent-muted'],
    color: colorVars['--color-accent'],
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  memoryMeta: {
    minWidth: 0,
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
  },
  sentinel: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    paddingBlock: '24px',
    minHeight: '48px',
  },
});

export default function HomePage() {
  const { manifest, isAdmin, publicSections } = useAuth();
  const years = useMemo(() => manifest?.years || [], [manifest]);

  // Optional filters — all off by default so News Feed is pure infinite scroll
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [selectedYear, setSelectedYear] = useState<string>('all');
  const [selectedMonth, setSelectedMonth] = useState<number>(0);
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [onlyMedia, setOnlyMedia] = useState(false);

  // Multi-year cache & infinite scroll state
  const [loadedByYear, setLoadedByYear] = useState<Record<string, ArchivePost[]>>({});
  const [loadedYearOrder, setLoadedYearOrder] = useState<string[]>([]);
  const [fetchingYear, setFetchingYear] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [lightbox, setLightbox] = useState<{ items: LightboxItem[]; index: number } | null>(null);
  const [memoryBannerDismissed, setMemoryBannerDismissed] = useState(false);

  const fetchingRef = useRef(false);
  const sentinelRef = useRef<HTMLDivElement>(null);

  const { data: stories } = useArchiveData<ArchiveStory[]>(
    isAdmin || publicSections.stories ? 'media/stories.json' : null
  );
  const { posts: userPosts } = useUserPosts();
  const { result: todayMemories, month: todayMonth, day: todayDay } = useTodayMemories();

  // Ordered list of years to stream based on active filter & sort
  const targetYears = useMemo(() => {
    if (years.length === 0) return [];
    if (selectedYear !== 'all') return [selectedYear];
    const list = years.map(y => y.year);
    return sortOrder === 'newest' ? list : [...list].reverse();
  }, [years, selectedYear, sortOrder]);

  const loadYear = useCallback(
    async (year: string) => {
      if (fetchingRef.current) return;
      if (loadedByYear[year]) {
        setLoadedYearOrder(prev => (prev.includes(year) ? prev : [...prev, year]));
        return;
      }
      fetchingRef.current = true;
      setFetchingYear(true);
      try {
        const posts = await fetchArchiveJson<ArchivePost[]>(`posts/years/${year}.json`);
        setLoadedByYear(prev => ({ ...prev, [year]: posts }));
        setLoadedYearOrder(prev => (prev.includes(year) ? prev : [...prev, year]));
      } catch {
        setLoadedByYear(prev => ({ ...prev, [year]: [] }));
        setLoadedYearOrder(prev => (prev.includes(year) ? prev : [...prev, year]));
      } finally {
        fetchingRef.current = false;
        setFetchingYear(false);
      }
    },
    [loadedByYear]
  );

  // Reset pagination and load first year whenever filter/sort changes
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
    setLoadedYearOrder([]);
    if (targetYears.length > 0) {
      const firstYear = targetYears[0];
      if (loadedByYear[firstYear]) {
        setLoadedYearOrder([firstYear]);
      } else {
        void loadYear(firstYear);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedYear, selectedMonth, onlyMedia, sortOrder, years.length]);

  // Combine currently loaded years + user-created posts and apply optional filters
  const filteredPosts = useMemo(() => {
    const activeYears = targetYears.filter(y => loadedYearOrder.includes(y));
    const combined: ArchivePost[] = [];

    for (const p of userPosts) {
      const d = new Date(p.timestamp * 1000);
      const yr = String(d.getUTCFullYear());
      if (selectedYear !== 'all' && yr !== selectedYear) continue;
      if (selectedMonth > 0 && d.getUTCMonth() + 1 !== selectedMonth) continue;
      if (onlyMedia && (!p.media || p.media.length === 0)) continue;
      combined.push(p);
    }

    for (const y of activeYears) {
      let batch = loadedByYear[y] || [];
      if (selectedMonth > 0) {
        batch = batch.filter(p => new Date(p.timestamp * 1000).getUTCMonth() + 1 === selectedMonth);
      }
      if (onlyMedia) {
        batch = batch.filter(p => p.media && p.media.length > 0);
      }
      combined.push(...batch);
    }

    return combined.sort((a, b) =>
      sortOrder === 'newest' ? b.timestamp - a.timestamp : a.timestamp - b.timestamp
    );
  }, [targetYears, loadedYearOrder, loadedByYear, userPosts, selectedMonth, selectedYear, onlyMedia, sortOrder]);

  const nextUnloadedYear = useMemo(
    () => targetYears.find(y => !loadedYearOrder.includes(y)) || null,
    [targetYears, loadedYearOrder]
  );

  const hasMore = visibleCount < filteredPosts.length || nextUnloadedYear !== null;

  // Auto-load next year if current loaded years don't yet fill the visible window
  useEffect(() => {
    if (!fetchingYear && nextUnloadedYear && filteredPosts.length < visibleCount) {
      void loadYear(nextUnloadedYear);
    }
  }, [fetchingYear, nextUnloadedYear, filteredPosts.length, visibleCount, loadYear]);

  // IntersectionObserver for seamless infinite scroll
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || !hasMore) return;

    const observer = new IntersectionObserver(
      entries => {
        if (!entries[0]?.isIntersecting) return;
        if (visibleCount < filteredPosts.length) {
          setVisibleCount(c => c + PAGE_SIZE);
        } else if (nextUnloadedYear && !fetchingRef.current) {
          void loadYear(nextUnloadedYear).then(() => {
            setVisibleCount(c => c + PAGE_SIZE);
          });
        }
      },
      { rootMargin: '600px 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [hasMore, visibleCount, filteredPosts.length, nextUnloadedYear, loadYear]);

  const currentYearMeta = years.find(y => y.year === selectedYear);
  const hasActiveFilter =
    selectedYear !== 'all' || selectedMonth > 0 || onlyMedia || sortOrder !== 'newest';

  const clearFilters = () => {
    setSelectedYear('all');
    setSelectedMonth(0);
    setOnlyMedia(false);
    setSortOrder('newest');
  };

  const visiblePosts = filteredPosts.slice(0, visibleCount);
  const recentStories = (stories || []).slice(0, 12);
  const initialLoading = loadedYearOrder.length === 0 && (fetchingYear || years.length === 0);

  const topMemoryGroup = todayMemories.groups[0];
  const topMemoryPhoto =
    topMemoryGroup?.posts.find(p => p.media?.[0]?.type === 'photo')?.media[0]?.uri ||
    topMemoryGroup?.stories.find(s => s.type === 'photo')?.uri ||
    null;
  const topMemoryPreview = topMemoryGroup
    ? topMemoryGroup.posts[0]?.text ||
      topMemoryGroup.posts[0]?.title ||
      (topMemoryGroup.friends[0]
        ? `Became friends with ${topMemoryGroup.friends[0].name}`
        : topMemoryGroup.events[0]?.name || `${topMemoryGroup.year} highlights`)
    : '';

  return (
    <div {...stylex.props(styles.feedCol)}>
      {/* Post Composer (Admin only) */}
      {isAdmin && <PostComposer />}

      {/* Stories Strip (Admin or when enabled publicly) */}
      {(isAdmin || publicSections.stories) && recentStories.length > 0 && (
        <div {...stylex.props(styles.storiesSection)}>
          <div {...stylex.props(styles.storiesHeader)}>
            <div {...stylex.props(styles.storiesTitle)}>
              <Sparkles size={16} color="var(--color-accent)" />
              <Text size="sm" weight="semibold" color="secondary">
                Stories
              </Text>
            </div>
            <Link to="/stories" {...stylex.props(styles.accentLink)}>
              See all {formatCount(stories?.length || 0)}
            </Link>
          </div>
          <div data-hide-scrollbar="" {...stylex.props(styles.storiesStrip)}>
            {recentStories.map((st, idx) => (
              <button
                key={st.id}
                type="button"
                onClick={() =>
                  setLightbox({
                    items: recentStories.map(s => ({
                      uri: s.uri,
                      type: s.type,
                      caption: s.title,
                      timestamp: s.timestamp,
                    })),
                    index: idx,
                  })
                }
                {...stylex.props(styles.storyCard)}
              >
                {st.type === 'video' ? (
                  <video
                    src={st.uri}
                    muted
                    preload="metadata"
                    {...stylex.props(styles.storyMedia)}
                  />
                ) : (
                  <img
                    src={st.uri}
                    alt="Story"
                    loading="lazy"
                    {...stylex.props(styles.storyMedia)}
                  />
                )}
                <div {...stylex.props(styles.storyScrim)} />
                <div {...stylex.props(styles.storyAvatarRing)}>
                  <Avatar
                    src={manifest?.profile.avatar}
                    name={manifest?.profile.name || 'Enamul Khan'}
                    size="xs"
                  />
                </div>
                <div {...stylex.props(styles.storyDate)}>{formatShortDate(st.timestamp)}</div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* On This Day Memory Card (Admin or when enabled publicly) */}
      {(isAdmin || publicSections.memories) && !memoryBannerDismissed && todayMemories.counts.total > 0 && (
        <Card padding={3} elevation="low" xstyle={styles.memoryCard}>
          <div {...stylex.props(styles.memoryRow)}>
            <Link to="/memories" {...stylex.props(styles.memoryLeft)}>
              {topMemoryPhoto ? (
                <img src={topMemoryPhoto} alt="Memory" {...stylex.props(styles.memoryThumb)} />
              ) : (
                <div {...stylex.props(styles.memoryIconBox)}>
                  <Clock size={20} />
                </div>
              )}
              <div {...stylex.props(styles.memoryMeta)}>
                <Text size="xsm" weight="bold" color="accent">
                  On This Day · {formatMonthName(todayMonth)} {todayDay}
                </Text>
                <Text size="sm" weight="semibold" color="primary" maxLines={1}>
                  {todayMemories.counts.total}{' '}
                  {todayMemories.counts.total === 1 ? 'memory' : 'memories'} to look back on
                </Text>
                {topMemoryPreview && (
                  <Text size="xsm" color="secondary" maxLines={1}>
                    {topMemoryPreview}
                  </Text>
                )}
              </div>
            </Link>
            <div {...stylex.props(styles.filterActions)}>
              <Link to="/memories" {...stylex.props(styles.accentLink)}>
                See all
              </Link>
              <Button
                size="sm"
                variant="ghost"
                icon={<X size={14} />}
                label="Dismiss memory banner"
                isIconOnly
                onClick={() => setMemoryBannerDismissed(true)}
              />
            </div>
          </div>
        </Card>
      )}

      {/* Optional Facebook-style Posts Header & BottomSheet Filters */}
      <Card padding={3} elevation="low" xstyle={styles.filterBarCard}>
        <div {...stylex.props(styles.filterTopBar)}>
          <div {...stylex.props(styles.filterTitleGroup)}>
            <Text size="lg" weight="bold" color="primary">
              Posts
            </Text>
            {hasActiveFilter && (
              <span {...stylex.props(styles.activeFilterChip)}>
                {[
                  selectedYear !== 'all' ? selectedYear : null,
                  selectedMonth > 0 ? formatMonthName(selectedMonth) : null,
                  onlyMedia ? 'With Media' : null,
                  sortOrder === 'oldest' ? 'Oldest First' : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
            )}
          </div>

          <div {...stylex.props(styles.filterActions)}>
            {hasActiveFilter && (
              <Button
                size="sm"
                variant="ghost"
                icon={<X size={14} />}
                label="Clear"
                onClick={clearFilters}
              />
            )}
            <Button
              size="sm"
              variant={hasActiveFilter ? 'primary' : 'secondary'}
              icon={<SlidersHorizontal size={14} />}
              label="Filters"
              onClick={() => setFiltersOpen(true)}
            />
          </div>
        </div>
      </Card>

      <BottomSheet
        isOpen={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        title="Filters"
        footer={
          <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
            {hasActiveFilter && (
              <Button size="sm" variant="ghost" label="Clear all" onClick={clearFilters} />
            )}
            <Button
              size="sm"
              variant="primary"
              label="Done"
              onClick={() => setFiltersOpen(false)}
            />
          </div>
        }
      >
        <div {...stylex.props(styles.filterRowControls)}>
          <Text size="xsm" weight="semibold" color="secondary">
            Sort &amp; Media
          </Text>
          <div {...stylex.props(styles.filterActions)}>
            <Button
              size="sm"
              variant={onlyMedia ? 'primary' : 'secondary'}
              icon={<ImageIcon size={14} />}
              label="With Media"
              onClick={() => setOnlyMedia(m => !m)}
            />
            <Button
              size="sm"
              variant="secondary"
              icon={<ArrowUpDown size={14} />}
              label={sortOrder === 'newest' ? 'Newest First' : 'Oldest First'}
              onClick={() => setSortOrder(s => (s === 'newest' ? 'oldest' : 'newest'))}
            />
          </div>
        </div>

        <Text size="xsm" weight="semibold" color="secondary">
          Year
        </Text>
        <div data-hide-scrollbar="" {...stylex.props(styles.pillRow)}>
          <button
            type="button"
            onClick={() => {
              setSelectedYear('all');
              setSelectedMonth(0);
            }}
            {...stylex.props(styles.pill, selectedYear === 'all' && styles.pillActive)}
          >
            All Years
          </button>
          {years.map(y => (
            <button
              key={y.year}
              type="button"
              onClick={() => {
                setSelectedYear(y.year);
                setSelectedMonth(0);
              }}
              {...stylex.props(styles.pill, selectedYear === y.year && styles.pillActive)}
            >
              {y.year} <span style={{ opacity: 0.75 }}>({y.count})</span>
            </button>
          ))}
        </div>

        {selectedYear !== 'all' && currentYearMeta && currentYearMeta.months.length > 1 && (
          <>
            <Text size="xsm" weight="semibold" color="secondary">
              Month
            </Text>
            <div data-hide-scrollbar="" {...stylex.props(styles.monthRow)}>
              <button
                type="button"
                onClick={() => setSelectedMonth(0)}
                {...stylex.props(styles.pill, selectedMonth === 0 && styles.pillActive)}
              >
                All Months
              </button>
              {currentYearMeta.months.map(m => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setSelectedMonth(m)}
                  {...stylex.props(styles.pill, selectedMonth === m && styles.pillActive)}
                >
                  {formatMonthName(m)}
                </button>
              ))}
            </div>
          </>
        )}
      </BottomSheet>

      {/* Infinite-Scrolling News Feed */}
      {initialLoading ? (
        <PostSkeleton count={3} />
      ) : filteredPosts.length === 0 && !nextUnloadedYear && !fetchingYear ? (
        <EmptyState
          icon={<FileText size={24} />}
          title="No posts found"
          description="Try clearing your filters to browse your full archive feed."
          action={
            hasActiveFilter ? (
              <Button variant="primary" label="Clear Filters" onClick={clearFilters} />
            ) : undefined
          }
        />
      ) : (
        <>
          {visiblePosts.map(post => (
            <PostCard
              key={post.id}
              post={post}
              onOpenLightbox={(items, index) => setLightbox({ items, index })}
            />
          ))}

          {/* Infinite Scroll Sentinel */}
          <div ref={sentinelRef} {...stylex.props(styles.sentinel)}>
            {hasMore ? (
              <Spinner size="md" label="Loading more posts..." />
            ) : (
              <Text size="xsm" color="secondary">
                You&apos;ve reached the end of your archive feed.
              </Text>
            )}
          </div>
        </>
      )}

      {lightbox && (
        <MediaLightbox
          items={lightbox.items}
          index={lightbox.index}
          onChangeIndex={index => setLightbox(prev => (prev ? { ...prev, index } : null))}
          onClose={() => setLightbox(null)}
        />
      )}
    </div>
  );
}
