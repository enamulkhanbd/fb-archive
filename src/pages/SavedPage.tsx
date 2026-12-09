import { Bookmark, ExternalLink, Folder } from 'lucide-react';
import { useArchiveData } from '../hooks/useArchiveData';
import { SavedData } from '../types/archive';
import { formatFullDate } from '../utils/format';

export default function SavedPage() {
  const { data, loading } = useArchiveData<SavedData>('saved/index.json');

  return (
    <div className="max-w-4xl mx-auto pb-16 space-y-4">
      <div className="fb-card p-5 flex items-center gap-3">
        <div className="w-11 h-11 rounded-full bg-purple-100 dark:bg-purple-950/50 text-purple-500 flex items-center justify-center">
          <Bookmark className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-fb-text dark:text-fb-dm-text">Saved</h1>
          <p className="text-sm text-fb-text-light dark:text-fb-dm-text-light">
            {data?.items.length || 0} saved items · {data?.collections.length || 0} collections
          </p>
        </div>
      </div>

      {data && data.collections.length > 0 && (
        <div className="fb-card p-4">
          <h2 className="text-sm font-bold text-fb-text-light dark:text-fb-dm-text-light uppercase tracking-wider mb-3">
            Collections
          </h2>
          <div className="flex flex-wrap gap-2">
            {data.collections.map(col => (
              <div
                key={col.id}
                className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-fb-gray dark:bg-fb-dm-hover text-sm font-semibold"
              >
                <Folder className="w-4 h-4 text-purple-500" />
                <span>{col.name}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {loading ? (
        <div className="fb-card p-10 text-center text-fb-text-light">Loading saved items...</div>
      ) : (
        <div className="space-y-2.5">
          {(data?.items || []).map(item => (
            <div key={item.id} className="fb-card p-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold text-sm text-fb-text dark:text-fb-dm-text">
                  {item.name || item.title}
                </p>
                {item.title && item.name && (
                  <p className="text-xs text-fb-text-light dark:text-fb-dm-text-light mt-0.5">
                    {item.title}
                  </p>
                )}
                <p className="text-xs text-fb-text-light dark:text-fb-dm-text-light mt-1">
                  {formatFullDate(item.timestamp)}
                </p>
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
