import { ReactNode } from 'react';

export function PostSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="space-y-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="fb-card p-4 space-y-3 animate-pulse">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-fb-gray-hover dark:bg-fb-dm-hover" />
            <div className="space-y-2 flex-1">
              <div className="h-3.5 w-36 rounded bg-fb-gray-hover dark:bg-fb-dm-hover" />
              <div className="h-2.5 w-24 rounded bg-fb-gray-hover dark:bg-fb-dm-hover" />
            </div>
          </div>
          <div className="space-y-2">
            <div className="h-3.5 w-full rounded bg-fb-gray-hover dark:bg-fb-dm-hover" />
            <div className="h-3.5 w-5/6 rounded bg-fb-gray-hover dark:bg-fb-dm-hover" />
            <div className="h-3.5 w-2/3 rounded bg-fb-gray-hover dark:bg-fb-dm-hover" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function GridSkeleton({ count = 9, cols = 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3' }: { count?: number; cols?: string }) {
  return (
    <div className={`grid ${cols} gap-3`}>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="fb-card p-3.5 flex items-center gap-3 animate-pulse">
          <div className="w-12 h-12 rounded-full bg-fb-gray-hover dark:bg-fb-dm-hover shrink-0" />
          <div className="space-y-2 flex-1">
            <div className="h-3.5 w-3/4 rounded bg-fb-gray-hover dark:bg-fb-dm-hover" />
            <div className="h-2.5 w-1/2 rounded bg-fb-gray-hover dark:bg-fb-dm-hover" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="fb-card py-12 px-6 text-center flex flex-col items-center justify-center gap-2">
      {icon && (
        <div className="w-12 h-12 rounded-full bg-fb-gray dark:bg-fb-dm-hover fb-muted flex items-center justify-center mb-1">
          {icon}
        </div>
      )}
      <p className="text-base font-semibold text-fb-text dark:text-fb-dm-text">{title}</p>
      {description && <p className="text-sm fb-muted max-w-md">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
