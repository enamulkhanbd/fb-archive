import { useState, useEffect } from 'react';
import * as stylex from '@stylexjs/stylex';
import { Activity, MessageSquare, ThumbsUp, Bell, Search as SearchIcon } from 'lucide-react';
import { Card } from '@astryxdesign/core/Card';
import { Button } from '@astryxdesign/core/Button';
import { Text } from '@astryxdesign/core/Text';
import { colorVars, radiusVars } from '@astryxdesign/core/theme/tokens.stylex';
import { useArchiveData, fetchArchiveJson } from '../hooks/useArchiveData';
import type {
  ActivityComment,
  ActivityReaction,
  ArchiveNotification,
  SearchHistoryItem,
} from '../types/archive';
import { formatFullDate, formatCount } from '../utils/format';
import PageHeader from '../components/ui/PageHeader';

type ActivityTab = 'comments' | 'reactions' | 'notifications' | 'searches';

const REACTION_EMOJI: Record<string, string> = {
  LIKE: '👍',
  LOVE: '❤️',
  HAHA: '😆',
  WOW: '😮',
  SORRY: '😢',
  ANGER: '😡',
  CARE: '🤗',
};

const styles = stylex.create({
  shell: {
    maxWidth: '1000px',
    marginInline: 'auto',
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
  },
  stack: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
  },
  commentBubble: {
    marginTop: '8px',
    marginBottom: 0,
    paddingBlock: '10px',
    paddingInline: '14px',
    borderRadius: '16px',
    backgroundColor: colorVars['--color-background-muted'],
    color: colorVars['--color-text-primary'],
    fontSize: '14px',
    lineHeight: 1.5,
    whiteSpace: 'pre-wrap',
  },
  chipRow: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '8px',
  },
  chip: {
    paddingBlock: '6px',
    paddingInline: '12px',
    borderRadius: radiusVars['--radius-full'],
    backgroundColor: colorVars['--color-background-muted'],
    fontSize: '12px',
    fontWeight: 600,
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    color: colorVars['--color-text-primary'],
  },
  listRow: {
    paddingBlock: '12px',
    paddingInline: '16px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '12px',
    borderBottomWidth: '1px',
    borderBottomStyle: 'solid',
    borderBottomColor: colorVars['--color-border'],
  },
  listRowLast: {
    borderBottomWidth: 0,
  },
  centerWrap: {
    display: 'flex',
    justifyContent: 'center',
    paddingTop: '8px',
  },
});

export default function ActivityLogPage() {
  const [tab, setTab] = useState<ActivityTab>('comments');

  const { data: commentsIdx } = useArchiveData<{ total: number; totalPages: number }>(
    'activity/comments-index.json'
  );
  const { data: reactionsIdx } = useArchiveData<{
    total: number;
    totalPages: number;
    breakdown: Record<string, number>;
  }>('activity/reactions-index.json');
  const { data: notifications } = useArchiveData<ArchiveNotification[]>(
    tab === 'notifications' ? 'activity/notifications.json' : null
  );
  const { data: searches } = useArchiveData<SearchHistoryItem[]>(
    tab === 'searches' ? 'activity/search-history.json' : null
  );

  const [commentPage, setCommentPage] = useState(1);
  const [comments, setComments] = useState<ActivityComment[]>([]);
  const [reactionPage, setReactionPage] = useState(1);
  const [reactions, setReactions] = useState<ActivityReaction[]>([]);

  useEffect(() => {
    if (tab !== 'comments') return;
    let cancelled = false;
    fetchArchiveJson<ActivityComment[]>(`activity/comments-page-${commentPage}.json`).then(batch => {
      if (!cancelled) setComments(prev => (commentPage === 1 ? batch : [...prev, ...batch]));
    });
    return () => {
      cancelled = true;
    };
  }, [tab, commentPage]);

  useEffect(() => {
    if (tab !== 'reactions') return;
    let cancelled = false;
    fetchArchiveJson<ActivityReaction[]>(`activity/reactions-page-${reactionPage}.json`).then(batch => {
      if (!cancelled) setReactions(prev => (reactionPage === 1 ? batch : [...prev, ...batch]));
    });
    return () => {
      cancelled = true;
    };
  }, [tab, reactionPage]);

  return (
    <div {...stylex.props(styles.shell)}>
      <PageHeader
        icon={<Activity size={22} />}
        tone="amber"
        title="Activity Log"
        subtitle={`${formatCount(commentsIdx?.total || 0)} comments · ${formatCount(reactionsIdx?.total || 0)} reactions`}
        tabs={[
          { id: 'comments', label: 'Comments', count: formatCount(commentsIdx?.total || 0), icon: <MessageSquare size={15} /> },
          { id: 'reactions', label: 'Reactions', count: formatCount(reactionsIdx?.total || 0), icon: <ThumbsUp size={15} /> },
          { id: 'notifications', label: 'Notifications', icon: <Bell size={15} /> },
          { id: 'searches', label: 'Search History', icon: <SearchIcon size={15} /> },
        ]}
        activeTab={tab}
        onTabChange={setTab}
      />

      {tab === 'comments' && (
        <div {...stylex.props(styles.stack)}>
          {comments.map(c => (
            <Card key={c.id} padding={4} elevation="low">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                <Text size="xsm" weight="semibold" color="primary">{c.title}</Text>
                <Text size="xsm" color="secondary">{formatFullDate(c.timestamp)}</Text>
              </div>
              {c.text && <p {...stylex.props(styles.commentBubble)}>{c.text}</p>}
            </Card>
          ))}
          {commentsIdx && commentPage < commentsIdx.totalPages && (
            <div {...stylex.props(styles.centerWrap)}>
              <Button
                variant="primary"
                size="lg"
                label={`Load More Comments (${comments.length} / ${formatCount(commentsIdx.total)})`}
                onClick={() => setCommentPage(p => p + 1)}
              />
            </div>
          )}
        </div>
      )}

      {tab === 'reactions' && (
        <div {...stylex.props(styles.stack)}>
          {reactionsIdx?.breakdown && (
            <Card padding={4} elevation="low">
              <div {...stylex.props(styles.chipRow)}>
                {Object.entries(reactionsIdx.breakdown)
                  .sort((a, b) => b[1] - a[1])
                  .map(([type, count]) => (
                    <div key={type} {...stylex.props(styles.chip)}>
                      <span>{REACTION_EMOJI[type] || '👍'}</span>
                      <span>{type}</span>
                      <Text size="xsm" color="accent" weight="bold">{formatCount(count)}</Text>
                    </div>
                  ))}
              </div>
            </Card>
          )}

          <Card padding={0} elevation="low">
            {reactions.map((r, idx) => (
              <div
                key={idx}
                {...stylex.props(
                  styles.listRow,
                  idx === reactions.length - 1 && styles.listRowLast
                )}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                  <span style={{ fontSize: '18px' }}>{REACTION_EMOJI[r.reaction] || '👍'}</span>
                  <Text size="sm" color="primary" maxLines={1}>{r.title}</Text>
                </div>
                <Text size="xsm" color="secondary" style={{ flexShrink: 0 }}>
                  {formatFullDate(r.timestamp)}
                </Text>
              </div>
            ))}
          </Card>

          {reactionsIdx && reactionPage < reactionsIdx.totalPages && (
            <div {...stylex.props(styles.centerWrap)}>
              <Button
                variant="primary"
                size="lg"
                label={`Load More Reactions (${formatCount(reactions.length)} / ${formatCount(reactionsIdx.total)})`}
                onClick={() => setReactionPage(p => p + 1)}
              />
            </div>
          )}
        </div>
      )}

      {tab === 'notifications' && (
        <Card padding={0} elevation="low">
          {(notifications || []).map((n, idx, arr) => (
            <div
              key={n.id}
              {...stylex.props(styles.listRow, idx === arr.length - 1 && styles.listRowLast)}
            >
              <Text size="sm" color="primary">{n.text}</Text>
              <Text size="xsm" color="secondary" style={{ flexShrink: 0 }}>
                {formatFullDate(n.timestamp)}
              </Text>
            </div>
          ))}
        </Card>
      )}

      {tab === 'searches' && (
        <Card padding={0} elevation="low">
          {(searches || []).map((s, idx, arr) => (
            <div
              key={s.id}
              {...stylex.props(styles.listRow, idx === arr.length - 1 && styles.listRowLast)}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <SearchIcon size={15} color="var(--color-icon-secondary)" />
                <Text size="sm" weight="medium" color="primary">{s.query}</Text>
              </div>
              <Text size="xsm" color="secondary" style={{ flexShrink: 0 }}>
                {formatFullDate(s.timestamp)}
              </Text>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}
