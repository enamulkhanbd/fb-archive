import { useState, useMemo, useEffect, type FormEvent, type ReactNode } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import * as stylex from '@stylexjs/stylex';
import {
  ArrowLeft,
  Search,
  X,
  Clock,
  Users,
  FileText,
  UserCheck,
  MessageCircle,
  Flag,
} from 'lucide-react';
import { Card } from '@astryxdesign/core/Card';
import { Text } from '@astryxdesign/core/Text';
import { colorVars, radiusVars, shadowVars } from '@astryxdesign/core/theme/tokens.stylex';
import { useArchiveData } from '../hooks/useArchiveData';
import type { SearchIndex } from '../types/archive';
import { formatShortDate, formatDateMs } from '../utils/format';
import Avatar from '../components/Avatar';
import { PostSkeleton } from '../components/ui/Skeleton';

type SearchTab = 'all' | 'posts' | 'groupPosts' | 'groups' | 'friends' | 'threads' | 'pages';

const RECENT_KEY = 'fb-archive:recent-searches:v1';
const MAX_RECENT = 8;

function loadRecent(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((s): s is string => typeof s === 'string' && s.trim().length > 0).slice(0, MAX_RECENT)
      : [];
  } catch {
    return [];
  }
}

function saveRecent(list: string[]) {
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, MAX_RECENT)));
  } catch {
    // ignore storage quota errors
  }
}

function highlightMatch(text: string, query: string): ReactNode {
  if (!query || !text) return text;
  const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`(${escaped})`, 'ig');
  const parts = text.split(regex);
  if (parts.length <= 1) return text;
  return parts.map((part, i) =>
    part.toLowerCase() === query.toLowerCase() ? (
      <mark key={i} {...stylex.props(styles.highlight)}>
        {part}
      </mark>
    ) : (
      part
    )
  );
}

const styles = stylex.create({
  shell: {
    maxWidth: '680px',
    marginInline: 'auto',
    paddingBottom: '28px',
    display: 'flex',
    flexDirection: 'column',
    gap: {
      default: '8px',
      '@media (min-width: 768px)': '12px',
    },
  },
  searchCard: {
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
  barRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '10px 12px',
  },
  backBtn: {
    width: '36px',
    height: '36px',
    borderRadius: radiusVars['--radius-full'],
    borderWidth: 0,
    backgroundColor: {
      default: 'transparent',
      ':hover': colorVars['--color-overlay-hover'],
    },
    color: colorVars['--color-text-primary'],
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    flexShrink: 0,
  },
  inputWrap: {
    position: 'relative',
    flex: 1,
    minWidth: 0,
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
    paddingRight: '38px',
    borderRadius: radiusVars['--radius-full'],
    borderWidth: 0,
    backgroundColor: colorVars['--color-background-muted'],
    color: colorVars['--color-text-primary'],
    fontSize: '15px',
    outline: 'none',
  },
  clearBtn: {
    position: 'absolute',
    right: '8px',
    top: '50%',
    transform: 'translateY(-50%)',
    width: '22px',
    height: '22px',
    borderRadius: radiusVars['--radius-full'],
    borderWidth: 0,
    backgroundColor: colorVars['--color-icon-secondary'],
    color: colorVars['--color-background-surface'],
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
  },
  pillStrip: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    overflowX: 'auto',
    paddingInline: '12px',
    paddingBottom: '10px',
  },
  pill: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '5px',
    paddingBlock: '7px',
    paddingInline: '14px',
    fontSize: '14px',
    fontWeight: 600,
    borderRadius: radiusVars['--radius-full'],
    borderWidth: 0,
    flexShrink: 0,
    cursor: 'pointer',
    backgroundColor: {
      default: 'transparent',
      ':hover': colorVars['--color-overlay-hover'],
    },
    color: colorVars['--color-text-primary'],
  },
  pillActive: {
    backgroundColor: {
      default: colorVars['--color-accent-muted'],
      ':hover': colorVars['--color-accent-muted'],
    },
    color: colorVars['--color-text-accent'],
  },
  card: {
    borderRadius: {
      default: '0px',
      '@media (min-width: 768px)': radiusVars['--radius-element'],
    },
    boxShadow: {
      default: 'none',
      '@media (min-width: 768px)': shadowVars['--shadow-low'],
    },
    overflow: 'hidden',
  },
  groupHead: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '8px',
    paddingTop: '14px',
    paddingBottom: '6px',
    paddingInline: '16px',
  },
  row: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '12px',
    paddingBlock: '9px',
    paddingInline: '16px',
    textDecoration: 'none',
    color: colorVars['--color-text-primary'],
    backgroundColor: {
      default: 'transparent',
      ':hover': colorVars['--color-overlay-hover'],
    },
  },
  rowLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    minWidth: 0,
    flex: 1,
  },
  iconCircle: {
    width: '36px',
    height: '36px',
    borderRadius: radiusVars['--radius-full'],
    backgroundColor: colorVars['--color-background-muted'],
    color: colorVars['--color-icon-secondary'],
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  rowText: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1px',
    minWidth: 0,
    flex: 1,
  },
  snippetRow: {
    display: 'block',
    paddingBlock: '10px',
    paddingInline: '16px',
    borderTopWidth: '1px',
    borderTopStyle: 'solid',
    borderTopColor: colorVars['--color-border'],
    textDecoration: 'none',
    color: colorVars['--color-text-primary'],
    backgroundColor: {
      default: 'transparent',
      ':hover': colorVars['--color-overlay-hover'],
    },
  },
  snippetText: {
    margin: 0,
    marginTop: '3px',
    fontSize: '14px',
    lineHeight: 1.42,
    color: colorVars['--color-text-primary'],
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-word',
  },
  highlight: {
    backgroundColor: 'rgba(255, 212, 59, 0.35)',
    color: 'inherit',
    borderRadius: '3px',
    paddingInline: '1px',
  },
  seeAllBtn: {
    width: '100%',
    height: '40px',
    borderWidth: 0,
    borderTopWidth: '1px',
    borderTopStyle: 'solid',
    borderTopColor: colorVars['--color-border'],
    backgroundColor: {
      default: 'transparent',
      ':hover': colorVars['--color-overlay-hover'],
    },
    color: colorVars['--color-text-primary'],
    fontSize: '14px',
    fontWeight: 600,
    cursor: 'pointer',
  },
  textBtn: {
    borderWidth: 0,
    backgroundColor: 'transparent',
    color: colorVars['--color-text-accent'],
    fontSize: '14px',
    fontWeight: 500,
    cursor: 'pointer',
    padding: 0,
  },
  removeBtn: {
    width: '32px',
    height: '32px',
    borderRadius: radiusVars['--radius-full'],
    borderWidth: 0,
    backgroundColor: {
      default: 'transparent',
      ':hover': colorVars['--color-overlay-hover'],
    },
    color: colorVars['--color-icon-secondary'],
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    flexShrink: 0,
  },
  emptyMsg: {
    paddingBlock: '36px',
    paddingInline: '20px',
    textAlign: 'center',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '6px',
  },
});

export default function SearchPage() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const urlQuery = params.get('q') || '';
  const [input, setInput] = useState(urlQuery);
  const [tab, setTab] = useState<SearchTab>('all');
  const [recent, setRecent] = useState<string[]>(() => loadRecent());

  const { data: index, loading } = useArchiveData<SearchIndex>('search/index.json');

  useEffect(() => {
    setInput(urlQuery);
  }, [urlQuery]);

  // Debounced live search updates URL cleanly
  useEffect(() => {
    const trimmed = input.trim();
    if (trimmed === urlQuery.trim()) return;
    const timer = window.setTimeout(() => {
      setParams(trimmed ? { q: trimmed } : {}, { replace: true });
    }, 160);
    return () => window.clearTimeout(timer);
  }, [input, urlQuery, setParams]);

  const recordRecent = (term: string) => {
    const clean = term.trim();
    if (!clean) return;
    setRecent(prev => {
      const next = [clean, ...prev.filter(x => x.toLowerCase() !== clean.toLowerCase())].slice(
        0,
        MAX_RECENT
      );
      saveRecent(next);
      return next;
    });
  };

  const removeRecent = (term: string) => {
    setRecent(prev => {
      const next = prev.filter(x => x !== term);
      saveRecent(next);
      return next;
    });
  };

  const rawQuery = input.trim();
  const q = rawQuery.toLowerCase();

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
    if (rawQuery) recordRecent(rawQuery);
    setParams(rawQuery ? { q: rawQuery } : {}, { replace: true });
  };

  const totalResults =
    results.posts.length +
    results.groupPosts.length +
    results.groups.length +
    results.friends.length +
    results.threads.length +
    results.pages.length;

  const tabs = ([
    { id: 'all', label: 'All', count: totalResults },
    { id: 'posts', label: 'Posts', count: results.posts.length },
    { id: 'groupPosts', label: 'Group posts', count: results.groupPosts.length },
    { id: 'groups', label: 'Groups', count: results.groups.length },
    { id: 'friends', label: 'Friends', count: results.friends.length },
    { id: 'threads', label: 'Chats', count: results.threads.length },
    { id: 'pages', label: 'Pages', count: results.pages.length },
  ] as Array<{ id: SearchTab; label: string; count: number }>).filter(
    t => t.id === 'all' || t.count > 0
  );

  return (
    <div {...stylex.props(styles.shell)}>
      {/* Facebook-style Search Bar + Pill Tabs */}
      <Card padding={0} elevation="low" xstyle={styles.searchCard}>
        <form onSubmit={handleSubmit} {...stylex.props(styles.barRow)}>
          <button
            type="button"
            aria-label="Back"
            onClick={() => navigate(-1)}
            {...stylex.props(styles.backBtn)}
          >
            <ArrowLeft size={20} />
          </button>

          <div {...stylex.props(styles.inputWrap)}>
            <span {...stylex.props(styles.searchIcon)}>
              <Search size={16} />
            </span>
            <input
              type="search"
              autoFocus
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder="Search Facebook"
              aria-label="Search archive"
              {...stylex.props(styles.searchInput)}
            />
            {input && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setInput('');
                  setTab('all');
                  setParams({}, { replace: true });
                }}
                {...stylex.props(styles.clearBtn)}
              >
                <X size={13} strokeWidth={2.5} />
              </button>
            )}
          </div>
        </form>

        {q && totalResults > 0 && (
          <div data-hide-scrollbar="" {...stylex.props(styles.pillStrip)} role="tablist">
            {tabs.map(t => {
              const isActive = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setTab(t.id)}
                  {...stylex.props(styles.pill, isActive && styles.pillActive)}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
        )}
      </Card>

      {/* Empty query: Facebook-style Recent searches */}
      {!q ? (
        <Card padding={0} elevation="low" xstyle={styles.card}>
          {recent.length === 0 ? (
            <div {...stylex.props(styles.emptyMsg)}>
              <Search size={24} />
              <Text size="base" weight="semibold" color="primary">
                Search your archive
              </Text>
              <Text size="sm" color="secondary">
                Posts, friends, groups, chats, and pages
              </Text>
            </div>
          ) : (
            <>
              <div {...stylex.props(styles.groupHead)}>
                <Text size="base" weight="bold" color="primary">
                  Recent
                </Text>
                <button
                  type="button"
                  onClick={() => {
                    setRecent([]);
                    saveRecent([]);
                  }}
                  {...stylex.props(styles.textBtn)}
                >
                  Clear all
                </button>
              </div>
              {recent.map(term => (
                <div key={term} {...stylex.props(styles.row)}>
                  <button
                    type="button"
                    onClick={() => {
                      setInput(term);
                      setParams({ q: term }, { replace: true });
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      flex: 1,
                      minWidth: 0,
                      border: 'none',
                      background: 'transparent',
                      padding: 0,
                      cursor: 'pointer',
                      textAlign: 'left',
                      color: 'inherit',
                    }}
                  >
                    <span {...stylex.props(styles.iconCircle)}>
                      <Clock size={17} />
                    </span>
                    <Text size="base" weight="medium" color="primary" maxLines={1}>
                      {term}
                    </Text>
                  </button>
                  <button
                    type="button"
                    aria-label={`Remove ${term}`}
                    onClick={() => removeRecent(term)}
                    {...stylex.props(styles.removeBtn)}
                  >
                    <X size={16} />
                  </button>
                </div>
              ))}
            </>
          )}
        </Card>
      ) : loading ? (
        <PostSkeleton count={3} />
      ) : totalResults === 0 ? (
        <Card padding={0} elevation="low" xstyle={styles.card}>
          <div {...stylex.props(styles.emptyMsg)}>
            <Search size={24} />
            <Text size="base" weight="semibold" color="primary">
              No results for &quot;{rawQuery}&quot;
            </Text>
            <Text size="sm" color="secondary">
              Try a shorter word or check spelling.
            </Text>
          </div>
        </Card>
      ) : (
        <>
          {(tab === 'all' || tab === 'friends') && results.friends.length > 0 && (
            <Card padding={0} elevation="low" xstyle={styles.card}>
              <div {...stylex.props(styles.groupHead)}>
                <Text size="base" weight="bold" color="primary">
                  Friends
                </Text>
              </div>
              {results.friends.slice(0, tab === 'all' ? 5 : 80).map((f, i) => (
                <div key={i} {...stylex.props(styles.row)}>
                  <div {...stylex.props(styles.rowLeft)}>
                    <Avatar name={f.n} size="md" />
                    <div {...stylex.props(styles.rowText)}>
                      <Text size="sm" weight="semibold" color="primary" maxLines={1}>
                        {highlightMatch(f.n, rawQuery)}
                      </Text>
                      <Text size="xsm" color="secondary">
                        Friend · {formatShortDate(f.t)}
                      </Text>
                    </div>
                  </div>
                  <UserCheck size={16} color="var(--color-icon-secondary)" />
                </div>
              ))}
              {tab === 'all' && results.friends.length > 5 && (
                <button
                  type="button"
                  onClick={() => setTab('friends')}
                  {...stylex.props(styles.seeAllBtn)}
                >
                  See all ({results.friends.length})
                </button>
              )}
            </Card>
          )}

          {(tab === 'all' || tab === 'groups') && results.groups.length > 0 && (
            <Card padding={0} elevation="low" xstyle={styles.card}>
              <div {...stylex.props(styles.groupHead)}>
                <Text size="base" weight="bold" color="primary">
                  Groups
                </Text>
              </div>
              {results.groups.slice(0, tab === 'all' ? 5 : 80).map(g => (
                <Link
                  key={g.sl}
                  to={`/groups/${g.sl}`}
                  onClick={() => recordRecent(rawQuery)}
                  {...stylex.props(styles.row)}
                >
                  <div {...stylex.props(styles.rowLeft)}>
                    <span {...stylex.props(styles.iconCircle)}>
                      <Users size={17} />
                    </span>
                    <div {...stylex.props(styles.rowText)}>
                      <Text size="sm" weight="semibold" color="primary" maxLines={1}>
                        {highlightMatch(g.n, rawQuery)}
                      </Text>
                      <Text size="xsm" color="secondary">
                        {g.pc} posts · {g.cc} comments
                      </Text>
                    </div>
                  </div>
                </Link>
              ))}
              {tab === 'all' && results.groups.length > 5 && (
                <button
                  type="button"
                  onClick={() => setTab('groups')}
                  {...stylex.props(styles.seeAllBtn)}
                >
                  See all ({results.groups.length})
                </button>
              )}
            </Card>
          )}

          {(tab === 'all' || tab === 'threads') && results.threads.length > 0 && (
            <Card padding={0} elevation="low" xstyle={styles.card}>
              <div {...stylex.props(styles.groupHead)}>
                <Text size="base" weight="bold" color="primary">
                  Chats
                </Text>
              </div>
              {results.threads.slice(0, tab === 'all' ? 5 : 60).map(t => (
                <Link
                  key={t.id}
                  to={`/messenger/${encodeURIComponent(t.id)}`}
                  onClick={() => recordRecent(rawQuery)}
                  {...stylex.props(styles.row)}
                >
                  <div {...stylex.props(styles.rowLeft)}>
                    <Avatar name={t.n} size="md" />
                    <div {...stylex.props(styles.rowText)}>
                      <Text size="sm" weight="semibold" color="primary" maxLines={1}>
                        {highlightMatch(t.n, rawQuery)}
                      </Text>
                      <Text size="xsm" color="secondary" maxLines={1}>
                        {highlightMatch(t.p, rawQuery)}
                      </Text>
                    </div>
                  </div>
                  <Text size="2xs" color="secondary">
                    {formatDateMs(t.t)}
                  </Text>
                </Link>
              ))}
              {tab === 'all' && results.threads.length > 5 && (
                <button
                  type="button"
                  onClick={() => setTab('threads')}
                  {...stylex.props(styles.seeAllBtn)}
                >
                  See all ({results.threads.length})
                </button>
              )}
            </Card>
          )}

          {(tab === 'all' || tab === 'posts') && results.posts.length > 0 && (
            <Card padding={0} elevation="low" xstyle={styles.card}>
              <div {...stylex.props(styles.groupHead)}>
                <Text size="base" weight="bold" color="primary">
                  Posts
                </Text>
              </div>
              {results.posts.slice(0, tab === 'all' ? 6 : 100).map(p => (
                <div key={p.id} {...stylex.props(styles.snippetRow)}>
                  <div {...stylex.props(styles.rowLeft)}>
                    <FileText size={14} color="var(--color-icon-secondary)" />
                    <Text size="xsm" color="secondary">
                      {formatShortDate(p.t)}
                    </Text>
                  </div>
                  <p {...stylex.props(styles.snippetText)}>{highlightMatch(p.s, rawQuery)}</p>
                </div>
              ))}
              {tab === 'all' && results.posts.length > 6 && (
                <button
                  type="button"
                  onClick={() => setTab('posts')}
                  {...stylex.props(styles.seeAllBtn)}
                >
                  See all ({results.posts.length})
                </button>
              )}
            </Card>
          )}

          {(tab === 'all' || tab === 'groupPosts') && results.groupPosts.length > 0 && (
            <Card padding={0} elevation="low" xstyle={styles.card}>
              <div {...stylex.props(styles.groupHead)}>
                <Text size="base" weight="bold" color="primary">
                  Group posts
                </Text>
              </div>
              {results.groupPosts.slice(0, tab === 'all' ? 6 : 100).map(p => (
                <Link
                  key={p.id}
                  to={`/groups/${p.gs}`}
                  onClick={() => recordRecent(rawQuery)}
                  {...stylex.props(styles.snippetRow)}
                >
                  <div {...stylex.props(styles.rowLeft)}>
                    <MessageCircle size={14} color="var(--color-icon-secondary)" />
                    <Text size="xsm" color="secondary">
                      {p.g} · {formatShortDate(p.t)}
                    </Text>
                  </div>
                  <p {...stylex.props(styles.snippetText)}>{highlightMatch(p.s, rawQuery)}</p>
                </Link>
              ))}
              {tab === 'all' && results.groupPosts.length > 6 && (
                <button
                  type="button"
                  onClick={() => setTab('groupPosts')}
                  {...stylex.props(styles.seeAllBtn)}
                >
                  See all ({results.groupPosts.length})
                </button>
              )}
            </Card>
          )}

          {(tab === 'all' || tab === 'pages') && results.pages.length > 0 && (
            <Card padding={0} elevation="low" xstyle={styles.card}>
              <div {...stylex.props(styles.groupHead)}>
                <Text size="base" weight="bold" color="primary">
                  Pages
                </Text>
              </div>
              {results.pages.slice(0, tab === 'all' ? 8 : 100).map((p, i) => (
                <div key={i} {...stylex.props(styles.row)}>
                  <div {...stylex.props(styles.rowLeft)}>
                    <span {...stylex.props(styles.iconCircle)}>
                      <Flag size={16} />
                    </span>
                    <Text size="sm" weight="semibold" color="primary" maxLines={1}>
                      {highlightMatch(p.n, rawQuery)}
                    </Text>
                  </div>
                </div>
              ))}
              {tab === 'all' && results.pages.length > 8 && (
                <button
                  type="button"
                  onClick={() => setTab('pages')}
                  {...stylex.props(styles.seeAllBtn)}
                >
                  See all ({results.pages.length})
                </button>
              )}
            </Card>
          )}
        </>
      )}
    </div>
  );
}
