import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import * as stylex from '@stylexjs/stylex';
import { Calendar, Sparkles, ArrowUpDown, Image as ImageIcon, FileText } from 'lucide-react';
import { Card } from '@astryxdesign/core/Card';
import { Button } from '@astryxdesign/core/Button';
import { Text } from '@astryxdesign/core/Text';
import { colorVars, radiusVars, shadowVars } from '@astryxdesign/core/theme/tokens.stylex';
import { useAuth } from '../context/AuthContext';
import { useArchiveData } from '../hooks/useArchiveData';
import type { ArchivePost, ArchiveStory } from '../types/archive';
import { formatMonthName, formatShortDate, formatCount } from '../utils/format';
import Avatar from '../components/Avatar';
import PostCard from '../components/PostCard';
import MediaLightbox, { type LightboxItem } from '../components/MediaLightbox';
import { PostSkeleton, EmptyState } from '../components/ui/Skeleton';

const PAGE_SIZE = 20;

const styles = stylex.create({
  feedCol: {
    maxWidth: '680px',
    marginInline: 'auto',
  },
  storiesSection: {
    marginBottom: '16px',
  },
  storiesHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: '8px',
    paddingInline: '4px',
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
    gap: '10px',
    overflowX: 'auto',
    paddingBottom: '6px',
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
  filterCard: {
    marginBottom: '16px',
  },
  filterInner: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  filterTopRow: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '8px',
  },
  filterLabel: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  filterControls: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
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
  pillActiveSolid: {
    backgroundColor: {
      default: colorVars['--color-accent-muted'],
      ':hover': colorVars['--color-accent-muted'],
    },
    color: colorVars['--color-text-accent'],
  },
  pillActiveSoft: {
    backgroundColor: {
      default: colorVars['--color-accent-muted'],
      ':hover': colorVars['--color-accent-muted'],
    },
    color: colorVars['--color-text-accent'],
  },
  countLine: {
    marginBottom: '12px',
    paddingInline: '4px',
  },
  loadMoreWrap: {
    display: 'flex',
    justifyContent: 'center',
    marginTop: '16px',
  },
});

export default function HomePage() {
  const { manifest } = useAuth();
  const years = useMemo(() => manifest?.years || [], [manifest]);

  const [selectedYear, setSelectedYear] = useState<string>(() => years[0]?.year || '');
  const [selectedMonth, setSelectedMonth] = useState<number>(0);
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [onlyMedia, setOnlyMedia] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [lightbox, setLightbox] = useState<{ items: LightboxItem[]; index: number } | null>(null);

  useEffect(() => {
    if (!selectedYear && years.length > 0) {
      setSelectedYear(years[0].year);
    }
  }, [years, selectedYear]);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [selectedYear, selectedMonth, sortOrder, onlyMedia]);

  const { data: yearPosts, loading } = useArchiveData<ArchivePost[]>(
    selectedYear ? `posts/years/${selectedYear}.json` : null
  );
  const { data: stories } = useArchiveData<ArchiveStory[]>('media/stories.json');

  const currentYearMeta = years.find(y => y.year === selectedYear);

  const filteredPosts = useMemo(() => {
    let list = yearPosts || [];
    if (selectedMonth > 0) {
      list = list.filter(p => new Date(p.timestamp * 1000).getUTCMonth() + 1 === selectedMonth);
    }
    if (onlyMedia) {
      list = list.filter(p => p.media && p.media.length > 0);
    }
    return [...list].sort((a, b) =>
      sortOrder === 'newest' ? b.timestamp - a.timestamp : a.timestamp - b.timestamp
    );
  }, [yearPosts, selectedMonth, onlyMedia, sortOrder]);

  const visiblePosts = filteredPosts.slice(0, visibleCount);
  const recentStories = (stories || []).slice(0, 12);

  return (
    <div {...stylex.props(styles.feedCol)}>
      {/* Stories Strip */}
      {recentStories.length > 0 && (
        <div {...stylex.props(styles.storiesSection)}>
          <div {...stylex.props(styles.storiesHeader)}>
            <div {...stylex.props(styles.storiesTitle)}>
              <Sparkles size={16} color="var(--color-accent)" />
              <Text size="sm" weight="semibold" color="secondary">
                Stories Archive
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

      {/* Jump-to-Year & Month Filter Card */}
      <Card padding={4} elevation="low" xstyle={styles.filterCard}>
        <div {...stylex.props(styles.filterInner)}>
          <div {...stylex.props(styles.filterTopRow)}>
            <div {...stylex.props(styles.filterLabel)}>
              <Calendar size={16} color="var(--color-accent)" />
              <Text size="sm" weight="semibold" color="primary">
                Jump to Year
              </Text>
            </div>

            <div {...stylex.props(styles.filterControls)}>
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
                label={sortOrder === 'newest' ? 'Newest' : 'Oldest'}
                onClick={() => setSortOrder(s => (s === 'newest' ? 'oldest' : 'newest'))}
              />
            </div>
          </div>

          <div data-hide-scrollbar="" {...stylex.props(styles.pillRow)}>
            {years.map(y => (
              <button
                key={y.year}
                type="button"
                onClick={() => {
                  setSelectedYear(y.year);
                  setSelectedMonth(0);
                }}
                {...stylex.props(
                  styles.pill,
                  selectedYear === y.year && styles.pillActiveSolid
                )}
              >
                {y.year} <span style={{ opacity: 0.78 }}>({y.count})</span>
              </button>
            ))}
          </div>

          {currentYearMeta && currentYearMeta.months.length > 1 && (
            <div data-hide-scrollbar="" {...stylex.props(styles.monthRow)}>
              <button
                type="button"
                onClick={() => setSelectedMonth(0)}
                {...stylex.props(styles.pill, selectedMonth === 0 && styles.pillActiveSoft)}
              >
                All Months
              </button>
              {currentYearMeta.months.map(m => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setSelectedMonth(m)}
                  {...stylex.props(styles.pill, selectedMonth === m && styles.pillActiveSoft)}
                >
                  {formatMonthName(m)}
                </button>
              ))}
            </div>
          )}
        </div>
      </Card>

      {/* Feed */}
      {loading ? (
        <PostSkeleton count={3} />
      ) : filteredPosts.length === 0 ? (
        <EmptyState
          icon={<FileText size={24} />}
          title="No posts found"
          description="Try switching to another year, month, or clearing the media filter."
        />
      ) : (
        <>
          <div {...stylex.props(styles.countLine)}>
            <Text size="xsm" color="secondary">
              Showing {visiblePosts.length} of {formatCount(filteredPosts.length)} posts in {selectedYear}
              {selectedMonth > 0 ? ` · ${formatMonthName(selectedMonth)}` : ''}
            </Text>
          </div>

          {visiblePosts.map(post => (
            <PostCard
              key={post.id}
              post={post}
              onOpenLightbox={(items, index) => setLightbox({ items, index })}
            />
          ))}

          {visibleCount < filteredPosts.length && (
            <div {...stylex.props(styles.loadMoreWrap)}>
              <Button
                variant="primary"
                size="lg"
                label={`Load More (${formatCount(filteredPosts.length - visibleCount)} remaining in ${selectedYear})`}
                onClick={() => setVisibleCount(c => c + PAGE_SIZE)}
              />
            </div>
          )}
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
