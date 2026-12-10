import { useState, useMemo, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import * as stylex from '@stylexjs/stylex';
import { Search, MessageCircle, ArrowLeft, ExternalLink } from 'lucide-react';
import { Card } from '@astryxdesign/core/Card';
import { Button } from '@astryxdesign/core/Button';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { colorVars, radiusVars, shadowVars } from '@astryxdesign/core/theme/tokens.stylex';
import { useAuth } from '../context/AuthContext';
import { useArchiveData } from '../hooks/useArchiveData';
import type { ThreadSummary, MessageThread } from '../types/archive';
import { formatDateMs, formatCount } from '../utils/format';
import Avatar from '../components/Avatar';
import MediaLightbox, { type LightboxItem } from '../components/MediaLightbox';

const MSG_CHUNK = 120;

const styles = stylex.create({
  shell: {
    maxWidth: '1152px',
    marginInline: 'auto',
    height: {
      default: 'calc(100dvh - 136px)',
      '@media (min-width: 768px)': 'calc(100dvh - 88px)',
    },
  },
  cardFrame: {
    height: '100%',
    overflow: 'hidden',
  },
  splitGrid: {
    height: '100%',
    display: 'grid',
    gridTemplateColumns: {
      default: '1fr',
      '@media (min-width: 768px)': '4fr 8fr',
    },
  },
  sidebar: {
    borderRightWidth: {
      default: '0px',
      '@media (min-width: 768px)': '1px',
    },
    borderRightStyle: 'solid',
    borderRightColor: colorVars['--color-border'],
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    minHeight: 0,
  },
  sidebarHiddenMobile: {
    display: {
      default: 'none',
      '@media (min-width: 768px)': 'flex',
    },
  },
  chatPane: {
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    minHeight: 0,
  },
  chatPaneHiddenMobile: {
    display: {
      default: 'none',
      '@media (min-width: 768px)': 'flex',
    },
  },
  sidebarHeader: {
    padding: '14px',
    borderBottomWidth: '1px',
    borderBottomStyle: 'solid',
    borderBottomColor: colorVars['--color-border'],
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
  },
  rowBetween: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '8px',
  },
  searchWrap: {
    position: 'relative',
    width: '100%',
  },
  searchWrapCompact: {
    position: 'relative',
    width: {
      default: '100%',
      '@media (min-width: 640px)': '210px',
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
  folderStrip: {
    display: 'flex',
    gap: '5px',
    overflowX: 'auto',
    paddingBottom: '2px',
  },
  pill: {
    paddingBlock: '5px',
    paddingInline: '11px',
    borderRadius: radiusVars['--radius-full'],
    borderWidth: 0,
    fontSize: '12px',
    fontWeight: 600,
    textTransform: 'capitalize',
    flexShrink: 0,
    cursor: 'pointer',
    backgroundColor: {
      default: colorVars['--color-background-muted'],
      ':hover': colorVars['--color-neutral'],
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
  threadList: {
    flex: 1,
    overflowY: 'auto',
    padding: '8px',
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
  },
  threadItem: {
    width: '100%',
    textAlign: 'left',
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '10px',
    borderRadius: radiusVars['--radius-element'],
    borderWidth: 0,
    cursor: 'pointer',
    backgroundColor: {
      default: 'transparent',
      ':hover': colorVars['--color-overlay-hover'],
    },
  },
  threadItemSelected: {
    backgroundColor: {
      default: colorVars['--color-accent-muted'],
      ':hover': colorVars['--color-accent-muted'],
    },
  },
  colMin: {
    minWidth: 0,
    flex: 1,
  },
  emptyCenter: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    textAlign: 'center',
    padding: '32px',
    gap: '6px',
  },
  chatHeader: {
    paddingBlock: '12px',
    paddingInline: '16px',
    borderBottomWidth: '1px',
    borderBottomStyle: 'solid',
    borderBottomColor: colorVars['--color-border'],
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '10px',
  },
  chatHeaderLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    minWidth: 0,
    flex: 1,
  },
  backBtnMobile: {
    display: {
      default: 'flex',
      '@media (min-width: 768px)': 'none',
    },
    width: '36px',
    height: '36px',
    borderRadius: radiusVars['--radius-full'],
    borderWidth: 0,
    backgroundColor: colorVars['--color-neutral'],
    color: colorVars['--color-icon-primary'],
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    cursor: 'pointer',
  },
  messagesScroll: {
    flex: 1,
    overflowY: 'auto',
    padding: '16px',
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
    backgroundColor: colorVars['--color-background-surface'],
  },
  msgGroupMe: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-end',
  },
  msgGroupOther: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start',
  },
  msgCol: {
    maxWidth: {
      default: '82%',
      '@media (min-width: 640px)': '70%',
    },
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
  },
  bubbleMe: {
    paddingBlock: '8px',
    paddingInline: '14px',
    borderRadius: '18px',
    borderBottomRightRadius: '4px',
    backgroundColor: colorVars['--color-accent'],
    color: colorVars['--color-on-accent'],
    fontSize: '14px',
    lineHeight: 1.45,
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-word',
  },
  bubbleOther: {
    paddingBlock: '8px',
    paddingInline: '14px',
    borderRadius: '18px',
    borderBottomLeftRadius: '4px',
    backgroundColor: colorVars['--color-background-muted'],
    color: colorVars['--color-text-primary'],
    fontSize: '14px',
    lineHeight: 1.45,
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-word',
  },
  photoRow: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '6px',
  },
  chatPhoto: {
    maxWidth: '240px',
    maxHeight: '240px',
    borderRadius: '12px',
    objectFit: 'cover',
    cursor: 'pointer',
  },
  chatVideo: {
    maxWidth: '280px',
    borderRadius: '12px',
    backgroundColor: '#000000',
  },
  shareLink: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    paddingBlock: '8px',
    paddingInline: '12px',
    borderRadius: '12px',
    backgroundColor: colorVars['--color-background-muted'],
    color: colorVars['--color-text-accent'],
    fontSize: '12px',
    textDecoration: {
      default: 'none',
      ':hover': 'underline',
    },
    wordBreak: 'break-all',
  },
  reactionsRow: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '4px',
    paddingInline: '4px',
  },
  reactionPill: {
    fontSize: '12px',
    paddingBlock: '2px',
    paddingInline: '6px',
    borderRadius: radiusVars['--radius-full'],
    backgroundColor: colorVars['--color-background-surface'],
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: colorVars['--color-border'],
    boxShadow: shadowVars['--shadow-low'],
  },
});

export default function MessengerPage() {
  const { threadId } = useParams<{ threadId?: string }>();
  const navigate = useNavigate();
  const { manifest } = useAuth();
  const myName = manifest?.profile.name || 'Enamul Khan';

  const { data: msgIndex, loading: indexLoading } = useArchiveData<{
    totalThreads: number;
    totalMessages: number;
    threads: ThreadSummary[];
  }>('messages/index.json');

  const [folder, setFolder] = useState<'all' | 'inbox' | 'e2ee' | 'requests' | 'filtered' | 'legacy'>('all');
  const [threadQuery, setThreadQuery] = useState('');
  const [chatSearch, setChatSearch] = useState('');
  const [showCount, setShowCount] = useState(MSG_CHUNK);
  const [lightbox, setLightbox] = useState<{ items: LightboxItem[]; index: number } | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const activeThreadId = threadId ? decodeURIComponent(threadId) : null;

  const { data: activeThread, loading: threadLoading } = useArchiveData<MessageThread>(
    activeThreadId ? `messages/threads/${activeThreadId}.json` : null
  );

  useEffect(() => {
    setShowCount(MSG_CHUNK);
    setChatSearch('');
  }, [activeThreadId]);

  useEffect(() => {
    if (activeThread && !chatSearch) {
      chatEndRef.current?.scrollIntoView({ behavior: 'auto' });
    }
  }, [activeThread, chatSearch]);

  const filteredThreads = useMemo(() => {
    const list = msgIndex?.threads || [];
    const q = threadQuery.trim().toLowerCase();
    return list.filter(t => {
      if (folder !== 'all' && t.folder !== folder) return false;
      if (q && !t.title.toLowerCase().includes(q) && !t.lastPreview.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [msgIndex, folder, threadQuery]);

  const displayedMessages = useMemo(() => {
    if (!activeThread) return [];
    const q = chatSearch.trim().toLowerCase();
    const list = q
      ? activeThread.messages.filter(m => m.content.toLowerCase().includes(q))
      : activeThread.messages;
    if (list.length <= showCount) return list;
    return list.slice(list.length - showCount);
  }, [activeThread, chatSearch, showCount]);

  const totalMatchingMsgs = useMemo(() => {
    if (!activeThread) return 0;
    const q = chatSearch.trim().toLowerCase();
    return q
      ? activeThread.messages.filter(m => m.content.toLowerCase().includes(q)).length
      : activeThread.messages.length;
  }, [activeThread, chatSearch]);

  return (
    <div {...stylex.props(styles.shell)}>
      <Card padding={0} elevation="low" xstyle={styles.cardFrame}>
        <div {...stylex.props(styles.splitGrid)}>
          {/* Left Pane: Thread List */}
          <aside
            {...stylex.props(
              styles.sidebar,
              Boolean(activeThreadId) && styles.sidebarHiddenMobile
            )}
          >
            <div {...stylex.props(styles.sidebarHeader)}>
              <div {...stylex.props(styles.rowBetween)}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <MessageCircle size={20} color="var(--color-accent)" />
                  <Heading level={1} weight="bold">
                    Chats
                  </Heading>
                </div>
                <Text size="xsm" color="secondary">
                  {formatCount(msgIndex?.totalMessages || 0)} msgs
                </Text>
              </div>

              <div {...stylex.props(styles.searchWrap)}>
                <span {...stylex.props(styles.searchIcon)}>
                  <Search size={15} />
                </span>
                <input
                  type="search"
                  value={threadQuery}
                  onChange={e => setThreadQuery(e.target.value)}
                  placeholder="Search Messenger"
                  aria-label="Search Messenger"
                  {...stylex.props(styles.searchInput)}
                />
              </div>

              <div data-hide-scrollbar="" {...stylex.props(styles.folderStrip)}>
                {(['all', 'inbox', 'e2ee', 'requests', 'filtered', 'legacy'] as const).map(f => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setFolder(f)}
                    {...stylex.props(styles.pill, folder === f && styles.pillActive)}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            <div {...stylex.props(styles.threadList)}>
              {indexLoading ? (
                <div style={{ padding: '32px', textAlign: 'center' }}>
                  <Text size="sm" color="secondary">Loading chats...</Text>
                </div>
              ) : filteredThreads.length === 0 ? (
                <div style={{ padding: '32px', textAlign: 'center' }}>
                  <Text size="sm" color="secondary">No conversations found.</Text>
                </div>
              ) : (
                filteredThreads.map(t => {
                  const isSelected = t.id === activeThreadId;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => navigate(`/messenger/${encodeURIComponent(t.id)}`)}
                      {...stylex.props(styles.threadItem, isSelected && styles.threadItemSelected)}
                    >
                      <Avatar name={t.title} size="md" />
                      <div {...stylex.props(styles.colMin)}>
                        <div {...stylex.props(styles.rowBetween)}>
                          <Text size="sm" weight="semibold" color="primary" maxLines={1}>
                            {t.title}
                          </Text>
                          <Text size="2xs" color="secondary">
                            {formatCount(t.messageCount)}
                          </Text>
                        </div>
                        <Text size="xsm" color="secondary" maxLines={1} display="block">
                          {t.lastPreview || 'No preview'}
                        </Text>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </aside>

          {/* Right Pane: Conversation */}
          <section
            {...stylex.props(
              styles.chatPane,
              !activeThreadId && styles.chatPaneHiddenMobile
            )}
          >
            {!activeThreadId ? (
              <div {...stylex.props(styles.emptyCenter)}>
                <MessageCircle size={52} color="var(--color-accent)" style={{ opacity: 0.4 }} />
                <Text size="lg" weight="semibold" color="primary">
                  Select a conversation
                </Text>
                <Text size="sm" color="secondary">
                  Browse all {formatCount(msgIndex?.totalThreads || 0)} threads and{' '}
                  {formatCount(msgIndex?.totalMessages || 0)} archived messages.
                </Text>
              </div>
            ) : threadLoading ? (
              <div {...stylex.props(styles.emptyCenter)}>
                <Text size="sm" color="secondary">Loading conversation...</Text>
              </div>
            ) : !activeThread ? (
              <div {...stylex.props(styles.emptyCenter)}>
                <Text size="sm" color="secondary">Conversation not found.</Text>
              </div>
            ) : (
              <>
                <div {...stylex.props(styles.chatHeader)}>
                  <div {...stylex.props(styles.chatHeaderLeft)}>
                    <button
                      type="button"
                      onClick={() => navigate('/messenger')}
                      aria-label="Back to chats"
                      {...stylex.props(styles.backBtnMobile)}
                    >
                      <ArrowLeft size={16} />
                    </button>
                    <Avatar name={activeThread.title} size="md" />
                    <div {...stylex.props(styles.colMin)}>
                      <Text size="base" weight="bold" color="primary" maxLines={1} display="block">
                        {activeThread.title}
                      </Text>
                      <Text size="xsm" color="secondary" maxLines={1} display="block">
                        {formatCount(activeThread.messageCount)} messages · {activeThread.folder}
                      </Text>
                    </div>
                  </div>

                  <div {...stylex.props(styles.searchWrapCompact)}>
                    <span {...stylex.props(styles.searchIcon)}>
                      <Search size={14} />
                    </span>
                    <input
                      type="search"
                      value={chatSearch}
                      onChange={e => setChatSearch(e.target.value)}
                      placeholder="Search in chat..."
                      aria-label="Search in chat"
                      {...stylex.props(styles.searchInput)}
                    />
                  </div>
                </div>

                <div {...stylex.props(styles.messagesScroll)}>
                  {totalMatchingMsgs > displayedMessages.length && (
                    <div style={{ textAlign: 'center', paddingBottom: '8px' }}>
                      <Button
                        size="sm"
                        variant="secondary"
                        label={`Load Older Messages (${formatCount(totalMatchingMsgs - displayedMessages.length)} more)`}
                        onClick={() => setShowCount(c => c + MSG_CHUNK)}
                      />
                    </div>
                  )}

                  {displayedMessages.map((msg, idx) => {
                    const isMe = msg.sender === myName;
                    return (
                      <div
                        key={`${msg.timestampMs}-${idx}`}
                        {...stylex.props(isMe ? styles.msgGroupMe : styles.msgGroupOther)}
                      >
                        {!isMe && (
                          <Text size="2xs" color="secondary" style={{ marginLeft: '8px', marginBottom: '2px' }}>
                            {msg.sender}
                          </Text>
                        )}

                        <div {...stylex.props(styles.msgCol)}>
                          {msg.content && (
                            <div {...stylex.props(isMe ? styles.bubbleMe : styles.bubbleOther)}>
                              {msg.content}
                            </div>
                          )}

                          {msg.photos.length > 0 && (
                            <div {...stylex.props(styles.photoRow)}>
                              {msg.photos.map((uri, pIdx) => (
                                <img
                                  key={pIdx}
                                  src={uri}
                                  alt="Chat photo"
                                  loading="lazy"
                                  onClick={() =>
                                    setLightbox({
                                      items: msg.photos.map(u => ({
                                        uri: u,
                                        type: 'photo',
                                        caption: msg.sender,
                                      })),
                                      index: pIdx,
                                    })
                                  }
                                  {...stylex.props(styles.chatPhoto)}
                                />
                              ))}
                            </div>
                          )}

                          {msg.videos.map((uri, vIdx) => (
                            <video
                              key={vIdx}
                              src={uri}
                              controls
                              preload="metadata"
                              {...stylex.props(styles.chatVideo)}
                            />
                          ))}

                          {msg.audio.map((uri, aIdx) => (
                            <audio key={aIdx} src={uri} controls style={{ maxWidth: '260px' }} />
                          ))}

                          {msg.gifs.map((uri, gIdx) => (
                            <img
                              key={gIdx}
                              src={uri}
                              alt="GIF"
                              loading="lazy"
                              style={{ maxWidth: '200px', borderRadius: '12px' }}
                            />
                          ))}

                          {msg.sticker && (
                            <img
                              src={msg.sticker}
                              alt="Sticker"
                              loading="lazy"
                              style={{ width: '96px', height: '96px', objectFit: 'contain' }}
                            />
                          )}

                          {msg.share && (
                            <a
                              href={msg.share.link}
                              target="_blank"
                              rel="noopener noreferrer"
                              {...stylex.props(styles.shareLink)}
                            >
                              <ExternalLink size={14} style={{ flexShrink: 0 }} />
                              <span>{msg.share.text || msg.share.link}</span>
                            </a>
                          )}

                          {msg.reactions.length > 0 && (
                            <div {...stylex.props(styles.reactionsRow)}>
                              {msg.reactions.map((r, rIdx) => (
                                <span
                                  key={rIdx}
                                  title={r.actor}
                                  {...stylex.props(styles.reactionPill)}
                                >
                                  {r.reaction}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>

                        <Text size="2xs" color="secondary" style={{ marginTop: '2px', paddingInline: '4px' }}>
                          {formatDateMs(msg.timestampMs)}
                        </Text>
                      </div>
                    );
                  })}
                  <div ref={chatEndRef} />
                </div>
              </>
            )}
          </section>
        </div>
      </Card>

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
