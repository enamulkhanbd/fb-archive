import { useState, useMemo, type FormEvent } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import * as stylex from '@stylexjs/stylex';
import { Search, Users, FileText, UserCheck, MessageCircle, Flag } from 'lucide-react';
import { Card } from '@astryxdesign/core/Card';
import { Button } from '@astryxdesign/core/Button';
import { Badge } from '@astryxdesign/core/Badge';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { colorVars, radiusVars } from '@astryxdesign/core/theme/tokens.stylex';
import { useArchiveData } from '../hooks/useArchiveData';
import type { SearchIndex } from '../types/archive';
import { formatShortDate, formatDateMs, formatCount } from '../utils/format';
import Avatar from '../components/Avatar';
import { PostSkeleton, EmptyState } from '../components/ui/Skeleton';

type SearchTab = 'all' | 'posts' | 'groupPosts' | 'groups' | 'friends' | 'threads' | 'pages';

const styles = stylex.create({
  shell: {
    maxWidth: '1000px',
    marginInline: 'auto',
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
  },
  searchForm: {
    display: 'flex',
    gap: '8px',
    paddingTop: '18px',
    paddingInline: '20px',
    paddingBottom: '18px',
  },
  searchFormWithTabs: {
    paddingBottom: '14px',
  },
  inputWrap: {
    position: 'relative',
    flex: 1,
  },
  searchIcon: {
    position: 'absolute',
    left: '14px',
    top: '50%',
    transform: 'translateY(-50%)',
    color: colorVars['--color-icon-secondary'],
    pointerEvents: 'none',
    display: 'flex',
  },
  searchInput: {
    width: '100%',
    height: '40px',
    paddingLeft: '40px',
    paddingRight: '14px',
    borderRadius: radiusVars['--radius-full'],
    borderWidth: 0,
    backgroundColor: colorVars['--color-background-muted'],
    color: colorVars['--color-text-primary'],
    fontSize: '14px',
    outline: 'none',
  },
  tabStrip: {
    display: 'flex',
    gap: '4px',
    overflowX: 'auto',
    borderTopWidth: '1px',
    borderTopStyle: 'solid',
    borderTopColor: colorVars['--color-border'],
    paddingInline: '12px',
    paddingTop: '4px',
  },
  tabBtn: {
    position: 'relative',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    paddingBlock: '12px',
    paddingInline: '14px',
    fontSize: '14px',
    fontWeight: 600,
    borderRadius: radiusVars['--radius-element'],
    borderWidth: 0,
    flexShrink: 0,
    cursor: 'pointer',
    backgroundColor: {
      default: 'transparent',
      ':hover': colorVars['--color-overlay-hover'],
    },
    color: colorVars['--color-text-secondary'],
  },
  tabBtnActive: {
    color: colorVars['--color-accent'],
    backgroundColor: {
      default: 'transparent',
      ':hover': 'transparent',
    },
  },
  tabBar: {
    position: 'absolute',
    bottom: 0,
    left: '8px',
    right: '8px',
    height: '3px',
    borderTopLeftRadius: '3px',
    borderTopRightRadius: '3px',
    backgroundColor: colorVars['--color-accent'],
  },
  sectionHeading: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    marginBottom: '12px',
  },
  twoColGrid: {
    display: 'grid',
    gridTemplateColumns: {
      default: '1fr',
      '@media (min-width: 640px)': '1fr 1fr',
    },
    gap: '10px',
  },
  mutedBox: {
    padding: '10px 12px',
    borderRadius: radiusVars['--radius-element'],
    backgroundColor: colorVars['--color-background-muted'],
  },
  hoverRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '10px',
    padding: '10px',
    borderRadius: radiusVars['--radius-element'],
    textDecoration: 'none',
    color: colorVars['--color-text-primary'],
    backgroundColor: {
      default: 'transparent',
      ':hover': colorVars['--color-overlay-hover'],
    },
  },
  hoverBox: {
    display: 'block',
    padding: '12px',
    borderRadius: radiusVars['--radius-element'],
    textDecoration: 'none',
    backgroundColor: {
      default: colorVars['--color-background-muted'],
      ':hover': colorVars['--color-neutral'],
    },
  },
  stack: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
  },
  chipWrap: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '8px',
  },
  chip: {
    paddingBlock: '6px',
    paddingInline: '12px',
    borderRadius: radiusVars['--radius-full'],
    backgroundColor: colorVars['--color-background-muted'],
    color: colorVars['--color-text-primary'],
    fontSize: '12px',
    fontWeight: 600,
  },
  snippetText: {
    margin: 0,
    fontSize: '14px',
    lineHeight: 1.5,
    color: colorVars['--color-text-primary'],
    whiteSpace: 'pre-wrap',
  },
});

export default function SearchPage() {
  const [params, setParams] = useSearchParams();
  const initialQuery = params.get('q') || '';
  const [input, setInput] = useState(initialQuery);
  const [tab, setTab] = useState<SearchTab>('all');

  const { data: index, loading } = useArchiveData<SearchIndex>('search/index.json');
  const q = initialQuery.trim().toLowerCase();

  const results = useMemo(() => {
    if (!index || !q) {
      return { posts: [], groupPosts: [], groups: [], friends: [], threads: [], pages: [] };
    }
    return {
      posts: index.posts.filter(p => p.s.toLowerCase().includes(q)),
      groupPosts: index.groupPosts.filter(
        p => p.s.toLowerCase().includes(q) || p.g.toLowerCase().includes(q)
      ),
      groups: index.groups.filter(g => g.n.toLowerCase().includes(q)),
      friends: index.friends.filter(f => f.n.toLowerCase().includes(q)),
      threads: index.threads.filter(
        t => t.n.toLowerCase().includes(q) || t.p.toLowerCase().includes(q)
      ),
      pages: index.pages.filter(p => p.n.toLowerCase().includes(q)),
    };
  }, [index, q]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setParams(input.trim() ? { q: input.trim() } : {});
  };

  const totalResults =
    results.posts.length +
    results.groupPosts.length +
    results.groups.length +
    results.friends.length +
    results.threads.length +
    results.pages.length;

  return (
    <div {...stylex.props(styles.shell)}>
      <Card padding={0} elevation="low" style={{ overflow: 'hidden' }}>
        <form
          onSubmit={handleSubmit}
          {...stylex.props(styles.searchForm, Boolean(q) && styles.searchFormWithTabs)}
        >
          <div {...stylex.props(styles.inputWrap)}>
            <span {...stylex.props(styles.searchIcon)}>
              <Search size={16} />
            </span>
            <input
              type="search"
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder="Search posts, groups, friends, Messenger, pages..."
              aria-label="Search archive"
              {...stylex.props(styles.searchInput)}
            />
          </div>
          <Button type="submit" variant="primary" size="lg" label="Search" />
        </form>

        {q && (
          <div data-hide-scrollbar="" {...stylex.props(styles.tabStrip)} role="tablist">
            {([
              { id: 'all', label: 'All', count: formatCount(totalResults) },
              { id: 'posts', label: 'Posts', count: results.posts.length },
              { id: 'groupPosts', label: 'Group Posts', count: results.groupPosts.length },
              { id: 'groups', label: 'Groups', count: results.groups.length },
              { id: 'friends', label: 'Friends', count: results.friends.length },
              { id: 'threads', label: 'Chats', count: results.threads.length },
              { id: 'pages', label: 'Pages', count: results.pages.length },
            ] as const).map(t => {
              const isActive = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setTab(t.id)}
                  {...stylex.props(styles.tabBtn, isActive && styles.tabBtnActive)}
                >
                  <span>{t.label}</span>
                  <Badge variant={isActive ? 'blue' : 'neutral'} label={String(t.count)} />
                  {isActive && <span {...stylex.props(styles.tabBar)} />}
                </button>
              );
            })}
          </div>
        )}
      </Card>

      {!q ? (
        <EmptyState
          icon={<Search size={24} />}
          title="Search your entire archive"
          description="Type any keyword in English or Bengali to search across posts, group posts, groups, friends, chats, and pages."
        />
      ) : loading ? (
        <PostSkeleton count={3} />
      ) : totalResults === 0 ? (
        <EmptyState
          icon={<Search size={24} />}
          title={`No results for "${initialQuery}"`}
          description="Try a different keyword or spelling."
        />
      ) : (
        <div {...stylex.props(styles.shell)}>
          {(tab === 'all' || tab === 'friends') && results.friends.length > 0 && (
            <Card padding={4} elevation="low">
              <div {...stylex.props(styles.sectionHeading)}>
                <UserCheck size={18} color="var(--color-accent)" />
                <Heading level={2} weight="bold">Friends ({results.friends.length})</Heading>
              </div>
              <div {...stylex.props(styles.twoColGrid)}>
                {results.friends.slice(0, tab === 'all' ? 6 : 60).map((f, i) => (
                  <div key={i} {...stylex.props(styles.mutedBox)} style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <Avatar name={f.n} size="sm" />
                    <div style={{ minWidth: 0 }}>
                      <Text size="sm" weight="semibold" color="primary" maxLines={1} display="block">{f.n}</Text>
                      <Text size="xsm" color="secondary" display="block">{formatShortDate(f.t)}</Text>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {(tab === 'all' || tab === 'groups') && results.groups.length > 0 && (
            <Card padding={4} elevation="low">
              <div {...stylex.props(styles.sectionHeading)}>
                <Users size={18} color="var(--color-accent)" />
                <Heading level={2} weight="bold">Groups ({results.groups.length})</Heading>
              </div>
              <div {...stylex.props(styles.stack)}>
                {results.groups.slice(0, tab === 'all' ? 6 : 60).map(g => (
                  <Link key={g.sl} to={`/groups/${g.sl}`} {...stylex.props(styles.hoverRow)}>
                    <Text size="sm" weight="semibold" color="primary">{g.n}</Text>
                    <Text size="xsm" color="secondary">{g.pc} posts · {g.cc} comments</Text>
                  </Link>
                ))}
              </div>
            </Card>
          )}

          {(tab === 'all' || tab === 'threads') && results.threads.length > 0 && (
            <Card padding={4} elevation="low">
              <div {...stylex.props(styles.sectionHeading)}>
                <MessageCircle size={18} color="var(--color-accent)" />
                <Heading level={2} weight="bold">Messenger ({results.threads.length})</Heading>
              </div>
              <div {...stylex.props(styles.stack)}>
                {results.threads.slice(0, tab === 'all' ? 6 : 50).map(t => (
                  <Link key={t.id} to={`/messenger/${encodeURIComponent(t.id)}`} {...stylex.props(styles.hoverRow)}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flex: 1 }}>
                      <Avatar name={t.n} size="sm" />
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <Text size="sm" weight="semibold" color="primary" maxLines={1} display="block">{t.n}</Text>
                        <Text size="xsm" color="secondary" maxLines={1} display="block">{t.p}</Text>
                      </div>
                    </div>
                    <Text size="2xs" color="secondary" style={{ flexShrink: 0 }}>{formatDateMs(t.t)}</Text>
                  </Link>
                ))}
              </div>
            </Card>
          )}

          {(tab === 'all' || tab === 'posts') && results.posts.length > 0 && (
            <Card padding={4} elevation="low">
              <div {...stylex.props(styles.sectionHeading)}>
                <FileText size={18} color="var(--color-accent)" />
                <Heading level={2} weight="bold">Posts ({results.posts.length})</Heading>
              </div>
              <div {...stylex.props(styles.stack)}>
                {results.posts.slice(0, tab === 'all' ? 10 : 80).map(p => (
                  <div key={p.id} {...stylex.props(styles.mutedBox)}>
                    <Text size="xsm" weight="semibold" color="accent" display="block" style={{ marginBottom: '4px' }}>
                      {formatShortDate(p.t)}
                    </Text>
                    <p {...stylex.props(styles.snippetText)}>{p.s}</p>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {(tab === 'all' || tab === 'groupPosts') && results.groupPosts.length > 0 && (
            <Card padding={4} elevation="low">
              <div {...stylex.props(styles.sectionHeading)}>
                <Users size={18} color="var(--color-accent)" />
                <Heading level={2} weight="bold">Group Posts ({results.groupPosts.length})</Heading>
              </div>
              <div {...stylex.props(styles.stack)}>
                {results.groupPosts.slice(0, tab === 'all' ? 10 : 80).map(p => (
                  <Link key={p.id} to={`/groups/${p.gs}`} {...stylex.props(styles.hoverBox)}>
                    <Text size="xsm" weight="semibold" color="accent" display="block" style={{ marginBottom: '4px' }}>
                      {p.g} · {formatShortDate(p.t)}
                    </Text>
                    <p {...stylex.props(styles.snippetText)}>{p.s}</p>
                  </Link>
                ))}
              </div>
            </Card>
          )}

          {(tab === 'all' || tab === 'pages') && results.pages.length > 0 && (
            <Card padding={4} elevation="low">
              <div {...stylex.props(styles.sectionHeading)}>
                <Flag size={18} color="var(--color-icon-orange)" />
                <Heading level={2} weight="bold">Pages ({results.pages.length})</Heading>
              </div>
              <div {...stylex.props(styles.chipWrap)}>
                {results.pages.slice(0, tab === 'all' ? 15 : 100).map((p, i) => (
                  <span key={i} {...stylex.props(styles.chip)}>{p.n}</span>
                ))}
              </div>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
