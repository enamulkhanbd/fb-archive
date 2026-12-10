import { Link } from 'react-router-dom';
import * as stylex from '@stylexjs/stylex';
import { Clock, MessageCircle } from 'lucide-react';
import { Card } from '@astryxdesign/core/Card';
import { Text } from '@astryxdesign/core/Text';
import { colorVars, radiusVars } from '@astryxdesign/core/theme/tokens.stylex';
import { useAuth } from '../../context/AuthContext';
import { useArchiveData } from '../../hooks/useArchiveData';
import type { ArchivePost, ThreadSummary } from '../../types/archive';
import { formatCount } from '../../utils/format';
import Avatar from '../Avatar';

const styles = stylex.create({
  aside: {
    display: {
      default: 'none',
      '@media (min-width: 1280px)': 'flex',
    },
    flexDirection: 'column',
    gap: '16px',
    width: '290px',
    flexShrink: 0,
    position: 'sticky',
    top: '68px',
    height: 'calc(100vh - 76px)',
    overflowY: 'auto',
    paddingLeft: '4px',
  },
  cardHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: '10px',
  },
  titleRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    color: colorVars['--color-text-secondary'],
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
  memoryBox: {
    display: 'block',
    padding: '10px',
    borderRadius: radiusVars['--radius-element'],
    backgroundColor: {
      default: colorVars['--color-accent-muted'],
      ':hover': colorVars['--color-overlay-hover'],
    },
    textDecoration: 'none',
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: '8px',
    textAlign: 'center',
  },
  statTile: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    padding: '8px',
    borderRadius: radiusVars['--radius-element'],
    backgroundColor: {
      default: colorVars['--color-background-muted'],
      ':hover': colorVars['--color-neutral'],
    },
    textDecoration: 'none',
    transitionProperty: 'background-color',
    transitionDuration: '120ms',
  },
  contactsHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingInline: '8px',
    marginBottom: '6px',
  },
  contactsList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
  },
  contactRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    paddingBlock: '7px',
    paddingInline: '8px',
    borderRadius: radiusVars['--radius-element'],
    textDecoration: 'none',
    backgroundColor: {
      default: 'transparent',
      ':hover': colorVars['--color-overlay-hover'],
    },
  },
  colMin: {
    minWidth: 0,
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    gap: '1px',
  },
});

export default function RightSidebar() {
  const { manifest } = useAuth();
  const { data: onThisDay } = useArchiveData<Record<string, ArchivePost[]>>('posts/on-this-day.json');
  const { data: msgIndex } = useArchiveData<{ threads: ThreadSummary[] }>('messages/index.json');

  const now = new Date();
  const todayKey = `${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const todayMemories = onThisDay?.[todayKey] || [];
  const counts = manifest?.counts;

  return (
    <aside {...stylex.props(styles.aside)}>
      {/* On This Day Memories */}
      <Card padding={3} elevation="low">
        <div {...stylex.props(styles.cardHeader)}>
          <div {...stylex.props(styles.titleRow)}>
            <Clock size={16} color="var(--color-accent)" />
            <Text size="sm" weight="semibold" color="secondary">
              On This Day
            </Text>
          </div>
          <Link to="/memories" {...stylex.props(styles.accentLink)}>
            See all
          </Link>
        </div>

        {todayMemories.length > 0 ? (
          <Link to="/memories" {...stylex.props(styles.memoryBox)}>
            <Text size="sm" weight="semibold" color="primary" display="block">
              {todayMemories.length} {todayMemories.length === 1 ? 'memory' : 'memories'} from this day
            </Text>
            <Text size="xsm" color="secondary" maxLines={2} display="block">
              {todayMemories[0].text || todayMemories[0].title || 'View photo memory'}
            </Text>
          </Link>
        ) : (
          <Link to="/memories" style={{ textDecoration: 'none' }}>
            <Text size="xsm" color="secondary" display="block">
              No posts on today&apos;s date — click to browse any date of the year.
            </Text>
          </Link>
        )}
      </Card>

      {/* Archive Summary */}
      {counts && (
        <Card padding={3} elevation="low">
          <div {...stylex.props(styles.cardHeader)}>
            <Text size="sm" weight="semibold" color="secondary">
              Your Archive
            </Text>
          </div>
          <div {...stylex.props(styles.statsGrid)}>
            {[
              { label: 'Posts', val: counts.posts, to: '/' },
              { label: 'Photos', val: counts.photos, to: '/photos' },
              { label: 'Groups', val: counts.groups, to: '/groups' },
              { label: 'Friends', val: counts.friends, to: '/friends' },
              { label: 'Messages', val: counts.messages, to: '/messenger' },
              { label: 'Reactions', val: counts.reactions, to: '/activity' },
            ].map(s => (
              <Link key={s.label} to={s.to} {...stylex.props(styles.statTile)}>
                <Text size="sm" weight="bold" color="accent">
                  {formatCount(s.val)}
                </Text>
                <Text size="2xs" color="secondary">
                  {s.label}
                </Text>
              </Link>
            ))}
          </div>
        </Card>
      )}

      {/* Contacts */}
      <div>
        <div {...stylex.props(styles.contactsHeader)}>
          <div {...stylex.props(styles.titleRow)}>
            <MessageCircle size={15} />
            <Text size="sm" weight="semibold" color="secondary">
              Contacts
            </Text>
          </div>
          <Link to="/messenger" {...stylex.props(styles.accentLink)}>
            Messenger
          </Link>
        </div>
        <div {...stylex.props(styles.contactsList)}>
          {(msgIndex?.threads || []).slice(0, 12).map(thread => (
            <Link
              key={thread.id}
              to={`/messenger/${encodeURIComponent(thread.id)}`}
              {...stylex.props(styles.contactRow)}
            >
              <Avatar name={thread.title} size="sm" />
              <div {...stylex.props(styles.colMin)}>
                <Text size="sm" weight="medium" color="primary" maxLines={1}>
                  {thread.title}
                </Text>
                <Text size="2xs" color="secondary" maxLines={1}>
                  {formatCount(thread.messageCount)} messages
                </Text>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </aside>
  );
}
