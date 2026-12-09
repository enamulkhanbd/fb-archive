import { useState, useMemo, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Search, MessageCircle, ArrowLeft, ExternalLink } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useArchiveData } from '../hooks/useArchiveData';
import { ThreadSummary, MessageThread } from '../types/archive';
import { formatDateMs, formatCount } from '../utils/format';
import Avatar from '../components/Avatar';
import MediaLightbox, { LightboxItem } from '../components/MediaLightbox';

const MSG_CHUNK = 120;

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
    // Show the most recent `showCount` messages (with button to load older)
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
    <div className="max-w-6xl mx-auto h-[calc(100vh-5.5rem)] md:h-[calc(100vh-5rem)] pb-14 md:pb-2">
      <div className="fb-card h-full overflow-hidden grid grid-cols-1 md:grid-cols-12">
        {/* Left Pane: Thread List */}
        <aside
          className={`md:col-span-4 border-r border-fb-gray-hover dark:border-fb-dm-border flex flex-col h-full ${
            activeThreadId ? 'hidden md:flex' : 'flex'
          }`}
        >
          <div className="p-3.5 border-b border-fb-gray-hover dark:border-fb-dm-border space-y-2.5">
            <div className="flex items-center justify-between">
              <h1 className="text-xl font-bold text-fb-text dark:text-fb-dm-text flex items-center gap-2">
                <MessageCircle className="w-5 h-5 text-fb-blue" />
                <span>Chats</span>
              </h1>
              <span className="text-xs text-fb-text-light dark:text-fb-dm-text-light">
                {formatCount(msgIndex?.totalMessages || 0)} msgs
              </span>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-fb-text-light absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={threadQuery}
                onChange={e => setThreadQuery(e.target.value)}
                placeholder="Search Messenger"
                className="w-full pl-9 pr-3 py-2 rounded-full bg-fb-gray dark:bg-fb-dm-hover text-sm focus:outline-none focus:ring-2 focus:ring-fb-blue"
              />
            </div>

            <div className="flex gap-1 overflow-x-auto pb-0.5">
              {(['all', 'inbox', 'e2ee', 'requests', 'filtered', 'legacy'] as const).map(f => (
                <button
                  key={f}
                  onClick={() => setFolder(f)}
                  className={`px-2.5 py-1 rounded-full text-xs font-semibold capitalize shrink-0 transition-colors ${
                    folder === f
                      ? 'bg-fb-light dark:bg-fb-blue/20 text-fb-blue'
                      : 'text-fb-text-light dark:text-fb-dm-text-light hover:bg-fb-gray dark:hover:bg-fb-dm-hover'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-2 space-y-0.5">
            {indexLoading ? (
              <p className="text-sm text-fb-text-light text-center py-8">Loading chats...</p>
            ) : filteredThreads.length === 0 ? (
              <p className="text-sm text-fb-text-light text-center py-8">No conversations found.</p>
            ) : (
              filteredThreads.map(t => {
                const isSelected = t.id === activeThreadId;
                return (
                  <button
                    key={t.id}
                    onClick={() => navigate(`/messenger/${encodeURIComponent(t.id)}`)}
                    className={`w-full text-left flex items-center gap-3 p-2.5 rounded-xl transition-colors ${
                      isSelected
                        ? 'bg-fb-light dark:bg-fb-blue/20'
                        : 'hover:bg-fb-gray dark:hover:bg-fb-dm-hover'
                    }`}
                  >
                    <Avatar name={t.title} size="md" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-semibold text-sm text-fb-text dark:text-fb-dm-text truncate">
                          {t.title}
                        </p>
                        <span className="text-[10px] text-fb-text-light shrink-0">
                          {formatCount(t.messageCount)}
                        </span>
                      </div>
                      <p className="text-xs text-fb-text-light dark:text-fb-dm-text-light truncate mt-0.5">
                        {t.lastPreview || 'No preview'}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Right Pane: Chat Conversation */}
        <section
          className={`md:col-span-8 flex flex-col h-full ${
            activeThreadId ? 'flex' : 'hidden md:flex'
          }`}
        >
          {!activeThreadId ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8 text-fb-text-light dark:text-fb-dm-text-light">
              <MessageCircle className="w-14 h-14 text-fb-blue/40 mb-3" />
              <p className="text-lg font-semibold text-fb-text dark:text-fb-dm-text">
                Select a conversation
              </p>
              <p className="text-sm mt-1">
                Browse all {formatCount(msgIndex?.totalThreads || 0)} threads and{' '}
                {formatCount(msgIndex?.totalMessages || 0)} archived messages.
              </p>
            </div>
          ) : threadLoading ? (
            <div className="flex-1 flex items-center justify-center text-fb-text-light">
              Loading conversation...
            </div>
          ) : !activeThread ? (
            <div className="flex-1 flex items-center justify-center text-fb-text-light">
              Conversation not found.
            </div>
          ) : (
            <>
              {/* Chat Header */}
              <div className="px-4 py-3 border-b border-fb-gray-hover dark:border-fb-dm-border flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    onClick={() => navigate('/messenger')}
                    className="md:hidden fb-icon-btn !w-9 !h-9"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <Avatar name={activeThread.title} size="md" />
                  <div className="min-w-0">
                    <h2 className="font-bold text-sm sm:text-base text-fb-text dark:text-fb-dm-text truncate">
                      {activeThread.title}
                    </h2>
                    <p className="text-xs text-fb-text-light dark:text-fb-dm-text-light truncate">
                      {formatCount(activeThread.messageCount)} messages · {activeThread.folder}
                    </p>
                  </div>
                </div>

                <div className="relative w-36 sm:w-52">
                  <Search className="w-3.5 h-3.5 text-fb-text-light absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={chatSearch}
                    onChange={e => setChatSearch(e.target.value)}
                    placeholder="Search in chat..."
                    className="w-full pl-8 pr-3 py-1.5 rounded-full bg-fb-gray dark:bg-fb-dm-hover text-xs focus:outline-none focus:ring-2 focus:ring-fb-blue"
                  />
                </div>
              </div>

              {/* Messages List */}
              <div className="flex-1 overflow-y-auto px-4 py-4 space-y-2.5 bg-white dark:bg-fb-dm-card">
                {totalMatchingMsgs > displayedMessages.length && (
                  <div className="text-center pb-2">
                    <button
                      onClick={() => setShowCount(c => c + MSG_CHUNK)}
                      className="fb-btn-secondary text-xs"
                    >
                      Load Older Messages ({formatCount(totalMatchingMsgs - displayedMessages.length)} more)
                    </button>
                  </div>
                )}

                {displayedMessages.map((msg, idx) => {
                  const isMe = msg.sender === myName;
                  return (
                    <div
                      key={`${msg.timestampMs}-${idx}`}
                      className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                    >
                      {!isMe && (
                        <span className="text-[11px] text-fb-text-light dark:text-fb-dm-text-light ml-2 mb-0.5">
                          {msg.sender}
                        </span>
                      )}

                      <div
                        className={`max-w-[80%] sm:max-w-[70%] space-y-1.5 ${
                          isMe ? 'items-end' : 'items-start'
                        }`}
                      >
                        {msg.content && (
                          <div
                            className={`px-3.5 py-2 rounded-2xl text-sm whitespace-pre-wrap break-words ${
                              isMe
                                ? 'bg-fb-blue text-white rounded-br-md'
                                : 'bg-fb-gray dark:bg-fb-dm-hover text-fb-text dark:text-fb-dm-text rounded-bl-md'
                            }`}
                          >
                            {msg.content}
                          </div>
                        )}

                        {msg.photos.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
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
                                className="max-w-[240px] max-h-[240px] rounded-xl object-cover cursor-pointer hover:brightness-95"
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
                            className="max-w-[280px] rounded-xl bg-black"
                          />
                        ))}

                        {msg.audio.map((uri, aIdx) => (
                          <audio key={aIdx} src={uri} controls className="max-w-[260px]" />
                        ))}

                        {msg.gifs.map((uri, gIdx) => (
                          <img
                            key={gIdx}
                            src={uri}
                            alt="GIF"
                            loading="lazy"
                            className="max-w-[200px] rounded-xl"
                          />
                        ))}

                        {msg.sticker && (
                          <img
                            src={msg.sticker}
                            alt="Sticker"
                            loading="lazy"
                            className="w-24 h-24 object-contain"
                          />
                        )}

                        {msg.share && (
                          <a
                            href={msg.share.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-fb-gray dark:bg-fb-dm-hover text-xs text-fb-blue hover:underline break-all"
                          >
                            <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                            <span>{msg.share.text || msg.share.link}</span>
                          </a>
                        )}

                        {msg.reactions.length > 0 && (
                          <div className="flex flex-wrap gap-1 px-1">
                            {msg.reactions.map((r, rIdx) => (
                              <span
                                key={rIdx}
                                title={r.actor}
                                className="text-xs px-1.5 py-0.5 rounded-full bg-white dark:bg-fb-dm-card border border-black/10 dark:border-white/10 shadow-sm"
                              >
                                {r.reaction}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <span className="text-[10px] text-fb-text-light dark:text-fb-dm-text-light mt-0.5 px-1">
                        {formatDateMs(msg.timestampMs)}
                      </span>
                    </div>
                  );
                })}
                <div ref={chatEndRef} />
              </div>
            </>
          )}
        </section>
      </div>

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
