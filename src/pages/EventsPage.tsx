import { useState } from 'react';
import * as stylex from '@stylexjs/stylex';
import { Calendar, MapPin } from 'lucide-react';
import { Card } from '@astryxdesign/core/Card';
import { Text } from '@astryxdesign/core/Text';
import { colorVars, radiusVars } from '@astryxdesign/core/theme/tokens.stylex';
import { useArchiveData } from '../hooks/useArchiveData';
import type { EventsData } from '../types/archive';
import { formatFullDate } from '../utils/format';
import PageHeader from '../components/ui/PageHeader';
import { PostSkeleton, EmptyState } from '../components/ui/Skeleton';

type EventTab = 'hosted' | 'joined' | 'interested' | 'invited' | 'declined';

const styles = stylex.create({
  shell: {
    maxWidth: '1000px',
    marginInline: 'auto',
  },
  stack: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  eventRow: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '16px',
  },
  dateBox: {
    width: '56px',
    height: '56px',
    borderRadius: radiusVars['--radius-element'],
    backgroundColor: colorVars['--color-background-red'],
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: colorVars['--color-border-red'],
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  monthLabel: {
    fontSize: '10px',
    fontWeight: 700,
    textTransform: 'uppercase',
    color: colorVars['--color-text-red'],
  },
  dayNum: {
    fontSize: '18px',
    fontWeight: 800,
    lineHeight: 1.1,
    color: colorVars['--color-text-primary'],
  },
  placeRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    marginTop: '4px',
    fontSize: '12px',
    color: colorVars['--color-text-secondary'],
  },
  desc: {
    marginTop: '8px',
    marginBottom: 0,
    fontSize: '14px',
    lineHeight: 1.5,
    color: colorVars['--color-text-primary'],
    whiteSpace: 'pre-wrap',
  },
});

export default function EventsPage() {
  const { data, loading } = useArchiveData<EventsData>('events/index.json');
  const [tab, setTab] = useState<EventTab>('joined');

  const tabs = [
    { id: 'joined' as const, label: 'Going', count: data?.joined.length || 0 },
    { id: 'interested' as const, label: 'Interested', count: data?.interested.length || 0 },
    { id: 'invited' as const, label: 'Invitations', count: data?.invited.length || 0 },
    { id: 'hosted' as const, label: 'Hosted', count: data?.hosted.length || 0 },
    { id: 'declined' as const, label: 'Declined', count: data?.declined.length || 0 },
  ];

  const list = data ? data[tab] : [];

  return (
    <div {...stylex.props(styles.shell)}>
      <PageHeader
        icon={<Calendar size={22} />}
        tone="red"
        title="Events"
        subtitle="Events you hosted, attended, or were invited to"
        tabs={tabs}
        activeTab={tab}
        onTabChange={setTab}
      />

      {loading ? (
        <PostSkeleton count={3} />
      ) : list.length === 0 ? (
        <EmptyState
          icon={<Calendar size={24} />}
          title="No events in this category"
          description="Try switching to another tab above."
        />
      ) : (
        <div {...stylex.props(styles.stack)}>
          {list.map((ev, idx) => (
            <Card key={`${ev.name}-${idx}`} padding={4} elevation="low">
              <div {...stylex.props(styles.eventRow)}>
                <div {...stylex.props(styles.dateBox)}>
                  <span {...stylex.props(styles.monthLabel)}>
                    {ev.startTimestamp
                      ? new Date(ev.startTimestamp * 1000).toLocaleDateString('en-US', { month: 'short' })
                      : 'EVT'}
                  </span>
                  <span {...stylex.props(styles.dayNum)}>
                    {ev.startTimestamp ? new Date(ev.startTimestamp * 1000).getDate() : '—'}
                  </span>
                </div>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <Text size="base" weight="bold" color="primary" display="block">
                    {ev.name}
                  </Text>
                  <Text size="xsm" color="accent" weight="medium" display="block">
                    {formatFullDate(ev.startTimestamp)}
                  </Text>
                  {ev.place && (
                    <div {...stylex.props(styles.placeRow)}>
                      <MapPin size={14} style={{ flexShrink: 0 }} />
                      <span>{ev.place}</span>
                    </div>
                  )}
                  {ev.description && <p {...stylex.props(styles.desc)}>{ev.description}</p>}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
