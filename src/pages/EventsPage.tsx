import { useState } from 'react';
import { Calendar, MapPin } from 'lucide-react';
import { useArchiveData } from '../hooks/useArchiveData';
import { EventsData } from '../types/archive';
import { formatFullDate } from '../utils/format';
import PageHeader from '../components/ui/PageHeader';
import { PostSkeleton, EmptyState } from '../components/ui/Skeleton';

type EventTab = 'hosted' | 'joined' | 'interested' | 'invited' | 'declined';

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
    <div className="max-w-[1000px] mx-auto">
      <PageHeader
        icon={<Calendar className="w-6 h-6" />}
        iconBgClass="bg-rose-100 dark:bg-rose-950/50 text-rose-500"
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
          icon={<Calendar className="w-6 h-6" />}
          title="No events in this category"
          description="Try switching to another tab above."
        />
      ) : (
        <div className="space-y-3">
          {list.map((ev, idx) => (
            <div key={`${ev.name}-${idx}`} className="fb-card p-4 flex items-start gap-4">
              <div className="w-14 h-14 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 flex flex-col items-center justify-center shrink-0">
                <span className="text-[10px] font-bold uppercase text-rose-600 dark:text-rose-400">
                  {ev.startTimestamp
                    ? new Date(ev.startTimestamp * 1000).toLocaleDateString('en-US', { month: 'short' })
                    : 'EVT'}
                </span>
                <span className="text-lg font-extrabold text-fb-text dark:text-fb-dm-text leading-none">
                  {ev.startTimestamp ? new Date(ev.startTimestamp * 1000).getDate() : '—'}
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="font-bold text-base text-fb-text dark:text-fb-dm-text">{ev.name}</h3>
                <p className="text-xs text-fb-blue font-medium mt-0.5">
                  {formatFullDate(ev.startTimestamp)}
                </p>
                {ev.place && (
                  <p className="text-xs fb-muted mt-1 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    <span>{ev.place}</span>
                  </p>
                )}
                {ev.description && (
                  <p className="text-sm text-fb-text dark:text-fb-dm-text mt-2 leading-relaxed whitespace-pre-wrap">
                    {ev.description}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
