import { Link } from 'react-router-dom';
import * as stylex from '@stylexjs/stylex';
import { Clock } from 'lucide-react';
import { Text } from '@astryxdesign/core/Text';
import { Card } from '@astryxdesign/core/Card';
import { Stack } from '@astryxdesign/core/Stack';
import { colorVars, radiusVars } from '@astryxdesign/core/theme/tokens.stylex';
import { useAuth } from '../../context/AuthContext';
import { useArchiveData } from '../../hooks/useArchiveData';
import { useTodayMemories } from '../../hooks/useTodayMemories';
import type { ThreadSummary } from '../../types/archive';
import { formatCount } from '../../utils/format';
import Avatar from '../Avatar';
import FollowButton from '../FollowButton';

const styles = stylex.create({
  aside: {
    display: {
      default: 'none',
      '@media (min-width: 1280px)': 'flex',
    },
    flexDirection: 'column',
    width: '300px',
    flexShrink: 0,
    position: 'sticky',
    top: '68px',
    height: 'calc(100vh - 76px)',
    overflowY: 'auto',
    paddingLeft: '8px',
  },
  section: {
    paddingBottom: '12px',
    marginBottom: '12px',
    borderBottomWidth: '1px',
    borderBottomStyle: 'solid',
    borderBottomColor: colorVars['--color-border'],
  },
  sectionHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingInline: '8px',
    marginBottom: '8px',
  },
  sectionTitle: {
    fontSize: '17px',
    fontWeight: 600,
    color: colorVars['--color-text-secondary'],
    margin: 0,
  },
  accentLink: {
    fontSize: '13px',
    fontWeight: 500,
    color: colorVars['--color-text-accent'],
    textDecoration: {
      default: 'none',
      ':hover': 'underline',
    },
  },
  memoryRow: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '10px',
    padding: '8px',
    borderRadius: radiusVars['--radius-element'],
    textDecoration: 'none',
    backgroundColor: {
      default: 'transparent',
      ':hover': colorVars['--color-overlay-hover'],
    },
    transitionProperty: 'background-color',
    transitionDuration: '120ms',
  },
  memoryIcon: {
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
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: '6px',
    paddingInline: '4px',
  },
  statTile: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    paddingBlock: '8px',
    paddingInline: '4px',
    borderRadius: radiusVars['--radius-element'],
    backgroundColor: {
      default: 'transparent',
      ':hover': colorVars['--color-overlay-hover'],
    },
    textDecoration: 'none',
    transitionProperty: 'background-color',
    transitionDuration: '120ms',
  },
  contactsList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
  },
  contactRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    paddingBlock: '7px',
    paddingInline: '8px',
    borderRadius: radiusVars['--radius-element'],
    textDecoration: 'none',
    backgroundColor: {
      default: 'transparent',
      ':hover': colorVars['--color-overlay-hover'],
    },
    transitionProperty: 'background-color',
    transitionDuration: '120ms',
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
  const { manifest, isAdmin, followerCount } = useAuth();
  const { result: todayMemories } = useTodayMemories();
  const { data: msgIndex } = useArchiveData<{ threads: ThreadSummary[] }>(
    isAdmin ? 'messages/index.json' : null
  );

  if (!isAdmin) {
    const name = manifest?.profile.name || 'Enamul Khan';
    const avatar = manifest?.profile.avatar || '';
    const rawBio: unknown = manifest?.profile.bio;
    const bio =
      typeof rawBio === 'string'
        ? rawBio
        : rawBio && typeof rawBio === 'object' && 'name' in rawBio && typeof (rawBio as { name?: unknown }).name === 'string'
        ? (rawBio as { name: string }).name
        : '';
    return (
      <aside {...stylex.props(styles.aside)}>
        <Card padding={4} elevation="low">
          <Stack gap={3} hAlign="center">
            <Link to="/profile" style={{ textDecoration: 'none' }}>
              <Avatar src={avatar} name={name} size="lg" />
            </Link>
            <Stack gap={1} hAlign="center">
              <Text size="base" weight="bold" color="primary">
                {name}
              </Text>
              <Text size="xsm" color="secondary">
                {formatCount(followerCount)} {followerCount === 1 ? 'follower' : 'followers'}
              </Text>
              {bio && (
                <Text size="xsm" color="secondary" maxLines={3}>
                  {bio}
                </Text>
              )}
            </Stack>
            <FollowButton fullWidth size="sm" />
          </Stack>
        </Card>
      </aside>
    );
  }

  const counts = manifest?.counts;
  const firstGroup = todayMemories.groups[0];
  const previewText = (() => {
    if (!firstGroup) return '';
    if (firstGroup.isJoinAnniversary) {
      return `Facebook join anniversary (${firstGroup.year})`;
    }
    if (firstGroup.posts[0]) {
      return firstGroup.posts[0].text || firstGroup.posts[0].title || 'View photo memory';
    }
    if (firstGroup.friends[0]) {
      return firstGroup.friends.length === 1
        ? `Became friends with ${firstGroup.friends[0].name}`
        : `Became friends with ${firstGroup.friends[0].name} and ${firstGroup.friends.length - 1} more`;
    }
    if (firstGroup.stories[0]) {
      return `${todayMemories.counts.stories} ${todayMemories.counts.stories === 1 ? 'story' : 'stories'} from ${firstGroup.year}`;
    }
    if (firstGroup.videos[0]) {
      return firstGroup.videos[0].title || `Video from ${firstGroup.year}`;
    }
    if (firstGroup.events[0]) {
      return firstGroup.events[0].name;
    }
    return 'Explore your memories';
  })();

  return (
    <aside {...stylex.props(styles.aside)}>
      {/* On This Day */}
      <div {...stylex.props(styles.section)}>
        <div {...stylex.props(styles.sectionHeader)}>
          <h3 {...stylex.props(styles.sectionTitle)}>On This Day</h3>
          <Link to="/memories" {...stylex.props(styles.accentLink)}>
            See all
          </Link>
        </div>

        <Link to="/memories" {...stylex.props(styles.memoryRow)}>
          <div {...stylex.props(styles.memoryIcon)}>
            <Clock size={18} />
          </div>
          <div {...stylex.props(styles.colMin)}>
            {todayMemories.counts.total > 0 ? (
              <>
                <Text size="sm" weight="semibold" color="primary" display="block">
                  {todayMemories.counts.total}{' '}
                  {todayMemories.counts.total === 1 ? 'memory' : 'memories'} today
                </Text>
                <Text size="xsm" color="secondary" maxLines={2} display="block">
                  {previewText}
                </Text>
              </>
            ) : (
              <Text size="sm" color="secondary" display="block">
                No memories on today&apos;s date. Browse any date of the year.
              </Text>
            )}
          </div>
        </Link>
      </div>

      {/* Your Archive */}
      {counts && (
        <div {...stylex.props(styles.section)}>
          <div {...stylex.props(styles.sectionHeader)}>
            <h3 {...stylex.props(styles.sectionTitle)}>Your Archive</h3>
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
                <Text size="sm" weight="bold" color="primary">
                  {formatCount(s.val)}
                </Text>
                <Text size="2xs" color="secondary">
                  {s.label}
                </Text>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Contacts */}
      <div>
        <div {...stylex.props(styles.sectionHeader)}>
          <h3 {...stylex.props(styles.sectionTitle)}>Contacts</h3>
          <Link to="/messenger" {...stylex.props(styles.accentLink)}>
            Messenger
          </Link>
        </div>
        <div {...stylex.props(styles.contactsList)}>
          {(msgIndex?.threads || []).slice(0, 14).map(thread => (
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
