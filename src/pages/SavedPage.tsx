import { Bookmark, ExternalLink, Folder } from 'lucide-react';
import { useArchiveData } from '../hooks/useArchiveData';
import { SavedData } from '../types/archive';
import { formatFullDate } from '../utils/format';
import PageHeader from '../components/ui/PageHeader';
import { PostSkeleton, EmptyState } from '../components/ui/Skeleton';

export default function SavedPage() {
  const { data, loading } = useArchiveData<SavedData>('saved/index.json');

  return (
    <div className="max-w-[1000px] mx-auto space-y-4">
      <PageHeader
        icon={<Bookmark className="w-6 h-6" />}
        iconBgClass="bg-purple-100 dark:bg-purple-950/50 text-purple-500"
        title="Saved"
        subtitle={`${data?.items.length || 0} saved items · ${data?.collections.length || 0} collections`}
      />

      {data && data.collections.length > 0 && (
        <div className="fb-card p-4">
          <h2 className="text-xs font-bold fb-muted uppercase tracking-wider mb-3">
            Collections
          </h2>
          <div className="flex flex-wrap gap-2">
            {data.collections.map(col => (
              <div
                key={col.id}
                className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-fb-gray dark:bg-fb-dm-hover text-sm font-semibold"
              >
                <Folder className="w-4 h-4 text-purple-500" />
                <span>{col.name}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {loading ? (
        <PostSkeleton count={3} />
      ) : !data || data.items.length === 0 ? (
        <EmptyState icon={<Bookmark className="w-6 h-6" />} title="No saved items" />
      ) : (
        <div className="space-y-2.5">
          {data.items.map(item => (
            <div key={item.id} className="fb-card p-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold text-sm text-fb-text dark:text-fb-dm-text">
                  {item.name || item.title}
                </p>
                {item.title && item.name && (
                  <p className="text-xs fb-muted mt-0.5">{item.title}</p>
                )}
                <p className="text-xs fb-muted mt-1">{formatFullDate(item.timestamp)}</p>
              </div>
              {item.url && (
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="fb-btn-secondary text-xs inline-flex items-center gap-1.5 shrink-0"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Open</span>
                </a>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
