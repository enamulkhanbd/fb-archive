import { useState, useMemo } from 'react';
import * as stylex from '@stylexjs/stylex';
import { Tv, Search } from 'lucide-react';
import { Card } from '@astryxdesign/core/Card';
import { Button } from '@astryxdesign/core/Button';
import { Text } from '@astryxdesign/core/Text';
import { colorVars, radiusVars } from '@astryxdesign/core/theme/tokens.stylex';
import { useArchiveData } from '../hooks/useArchiveData';
import { useUserPosts } from '../hooks/useUserPosts';
import { useAuth } from '../context/AuthContext';
import type { ArchiveVideo } from '../types/archive';
import { formatFullDate, formatCount } from '../utils/format';
import Avatar from '../components/Avatar';
import PageHeader from '../components/ui/PageHeader';
import { PostSkeleton, EmptyState } from '../components/ui/Skeleton';

const PAGE_SIZE = 12;

const styles = stylex.create({
  shell: {
    maxWidth: '680px',
    marginInline: 'auto',
  },
  searchWrap: {
    position: 'relative',
    width: {
      default: '100%',
      '@media (min-width: 640px)': '240px',
    },
  },
  searchIcon: {
    position: 'absolute',
    left: '11px',
    top: '50%',
    transform: 'translateY(-50%)',
    color: colorVars['--color-icon-secondary'],
    pointerEvents: 'none',
    display: 'flex',
  },
  searchInput: {
    width: '100%',
    height: '36px',
    paddingLeft: '34px',
    paddingRight: '12px',
    borderRadius: radiusVars['--radius-full'],
    borderWidth: 0,
    backgroundColor: colorVars['--color-background-muted'],
    color: colorVars['--color-text-primary'],
    fontSize: '13px',
    outline: 'none',
  },
  stack: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
  },
  videoHeader: {
    padding: '14px 16px',
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
  },
  descText: {
    paddingInline: '16px',
    paddingBottom: '12px',
    fontSize: '15px',
    lineHeight: 1.55,
    color: colorVars['--color-text-primary'],
    whiteSpace: 'pre-wrap',
    margin: 0,
  },
  videoStage: {
    backgroundColor: '#000000',
  },
  videoEl: {
    width: '100%',
    maxHeight: {
      default: '78dvh',
      '@media (min-width: 768px)': '540px',
    },
    display: 'block',
    marginInline: 'auto',
    backgroundColor: '#000000',
  },
  centerWrap: {
    display: 'flex',
    justifyContent: 'center',
    paddingTop: '8px',
  },
});

export default function WatchPage() {
  const { manifest } = useAuth();
  const { data: videos, loading } = useArchiveData<ArchiveVideo[]>('media/videos.json');
  const { posts: userPosts } = useUserPosts();
  const [query, setQuery] = useState('');
  const [visible, setVisible] = useState(PAGE_SIZE);

  const mergedVideos = useMemo<ArchiveVideo[]>(() => {
    const userVids: ArchiveVideo[] = [];
    for (const p of userPosts) {
      for (let i = 0; i < (p.media || []).length; i++) {
        const m = p.media[i];
        if (m.type === 'video') {
          userVids.push({
            id: `${p.id}-vid-${i}`,
            uri: m.uri,
            timestamp: m.timestamp || p.timestamp,
            title: m.title || '',
            description: m.description || p.text || '',
          });
        }
      }
    }
    const base = videos || [];
    if (userVids.length === 0) return base;
    const seen = new Set(userVids.map(v => v.uri));
    return [...userVids, ...base.filter(v => !seen.has(v.uri))];
  }, [userPosts, videos]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return mergedVideos;
    return mergedVideos.filter(
      v => v.description.toLowerCase().includes(q) || v.title.toLowerCase().includes(q)
    );
  }, [mergedVideos, query]);

  return (
    <div {...stylex.props(styles.shell)}>
      <PageHeader
        icon={<Tv size={22} />}
        tone="cyan"
        title="Video"
        subtitle={`${formatCount(mergedVideos.length)} videos in your archive`}
        actions={
          <div {...stylex.props(styles.searchWrap)}>
            <span {...stylex.props(styles.searchIcon)}>
              <Search size={15} />
            </span>
            <input
              type="search"
              value={query}
              onChange={e => {
                setQuery(e.target.value);
                setVisible(PAGE_SIZE);
              }}
              placeholder="Search videos..."
              aria-label="Search videos"
              {...stylex.props(styles.searchInput)}
            />
          </div>
        }
      />

      {loading ? (
        <PostSkeleton count={3} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Tv size={24} />}
          title="No videos found"
          description={query ? `No videos matching "${query}".` : 'No videos archived.'}
        />
      ) : (
        <div {...stylex.props(styles.stack)}>
          {filtered.slice(0, visible).map(v => (
            <Card key={v.id} padding={0} elevation="low" style={{ overflow: 'hidden' }}>
              <article>
                <div {...stylex.props(styles.videoHeader)}>
                  <Avatar
                    src={manifest?.profile.avatar}
                    name={manifest?.profile.name || 'Enamul Khan'}
                    size="md"
                  />
                  <div style={{ minWidth: 0 }}>
                    <Text size="sm" weight="semibold" color="primary" display="block">
                      {manifest?.profile.name}
                    </Text>
                    <Text size="xsm" color="secondary" display="block">
                      {formatFullDate(v.timestamp)}
                    </Text>
                  </div>
                </div>
                {(v.description || v.title) && (
                  <p {...stylex.props(styles.descText)}>{v.description || v.title}</p>
                )}
                <div {...stylex.props(styles.videoStage)}>
                  <video
                    src={v.uri}
                    controls
                    preload="metadata"
                    {...stylex.props(styles.videoEl)}
                  />
                </div>
              </article>
            </Card>
          ))}

          {visible < filtered.length && (
            <div {...stylex.props(styles.centerWrap)}>
              <Button
                variant="primary"
                size="lg"
                label={`Load More Videos (${filtered.length - visible} remaining)`}
                onClick={() => setVisible(c => c + PAGE_SIZE)}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
