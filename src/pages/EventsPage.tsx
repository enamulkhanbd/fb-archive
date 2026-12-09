import { useState } from 'react';
import { Calendar, MapPin } from 'lucide-react';
import { useArchiveData } from '../hooks/useArchiveData';
import { EventsData } from '../types/archive';
import { formatFullDate } from '../utils/format';

type EventTab = 'hosted' | 'joined' | 'interested' | 'invited' | 'declined';

export default function EventsPage() {
  const { data, loading } = useArchiveData<EventsData>('events/index.json');
  const [tab, setTab] = useState<EventTab>('joined');

  const tabs: Array<{ id: EventTab; label: string; count: number }> = [
    { id: 'joined', label: 'Going', count: data?.joined.length || 0 },
    { id: 'interested', label: 'Interested', count: data?.interested.length || 0 },
    { id: 'invited', label: 'Invitations', count: data?.invited.length || 0 },
    { id: 'hosted', label: 'Hosted', count: data?.hosted.length || 0 },
    { id: 'declined', label: 'Declined', count: data?.declined.length || 0 },
  ];

  const list = data ? data[tab] : [];

  return (
    <div className="max-w-4xl mx-auto pb-16">
      <div className="fb-card p-5 mb-4 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-full bg-rose-100 dark:bg-rose-950/50 text-rose-500 flex items-center justify-center">
            <Calendar className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-fb-text dark:text-fb-dm-text">Events</h1>
            <p className="text-sm text-fb-text-light dark:text-fb-dm-text-light">
              Events you hosted, attended, or were invited to
            </p>
          </div>
        </div>

        <div className="flex gap-2 overflow-x-auto pt-1 border-t border-fb-gray-hover dark:border-fb-dm-border">
          {tabs.map(t => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold shrink-0 transition-colors ${
                tab === t.id
                  ? 'bg-fb-blue text-white'
                  : 'bg-fb-gray dark:bg-fb-dm-hover text-fb-text dark:text-fb-dm-text'
              }`}
            >
              {t.label} ({t.count})
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="fb-card p-10 text-center text-fb-text-light">Loading events...</div>
      ) : list.length === 0 ? (
        <div className="fb-card p-10 text-center text-fb-text-light">No events in this category.</div>
      ) : (
        <div className="space-y-3">
          {list.map((ev, idx) => (
            <div key={`${ev.name}-${idx}`} className="fb-card p-4 flex items-start gap-4">
              <div className="w-14 h-14 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 flex flex-col items-center justify-center shrink-0">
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
                  <p className="text-xs text-fb-text-light dark:text-fb-dm-text-light mt-1 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    <span>{ev.place}</span>
                  </p>
                )}
                {ev.description && (
                  <p className="text-sm text-fb-text dark:text-fb-dm-text mt-2 whitespace-pre-wrap">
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
