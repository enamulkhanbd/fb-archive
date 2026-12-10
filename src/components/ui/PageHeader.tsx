import { ReactNode } from 'react';

export interface TabOption<T extends string = string> {
  id: T;
  label: string;
  count?: number | string;
  icon?: ReactNode;
}

interface PageHeaderProps<T extends string = string> {
  icon: ReactNode;
  iconBgClass?: string;
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  tabs?: TabOption<T>[];
  activeTab?: T;
  onTabChange?: (id: T) => void;
}

export default function PageHeader<T extends string = string>({
  icon,
  iconBgClass = 'bg-fb-light dark:bg-fb-blue/20 text-fb-blue',
  title,
  subtitle,
  actions,
  tabs,
  activeTab,
  onTabChange,
}: PageHeaderProps<T>) {
  return (
    <div className="fb-card px-4 sm:px-5 pt-4 sm:pt-5 pb-0 mb-4 overflow-hidden">
      <div className={`flex flex-wrap items-center justify-between gap-3 ${tabs?.length ? 'pb-4' : 'pb-5'}`}>
        <div className="flex items-center gap-3 min-w-0">
          <div className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${iconBgClass}`}>
            {icon}
          </div>
          <div className="min-w-0">
            <h1 className="text-2xl font-bold text-fb-text dark:text-fb-dm-text leading-tight truncate">
              {title}
            </h1>
            {subtitle && (
              <p className="text-sm fb-muted mt-0.5 truncate">{subtitle}</p>
            )}
          </div>
        </div>

        {actions && <div className="flex items-center gap-2 w-full sm:w-auto">{actions}</div>}
      </div>

      {tabs && tabs.length > 0 && onTabChange && (
        <div className="flex gap-1 overflow-x-auto no-scrollbar border-t fb-divider pt-1 -mx-1 px-1">
          {tabs.map(t => {
            const isActive = t.id === activeTab;
            return (
              <button
                key={t.id}
                onClick={() => onTabChange(t.id)}
                className={`relative px-4 py-3 text-sm font-semibold rounded-lg transition-colors shrink-0 flex items-center gap-1.5 ${
                  isActive
                    ? 'text-fb-blue'
                    : 'fb-muted hover:bg-fb-gray dark:hover:bg-fb-dm-hover'
                }`}
              >
                {t.icon}
                <span>{t.label}</span>
                {t.count !== undefined && (
                  <span
                    className={`text-xs px-1.5 py-0.5 rounded-full ${
                      isActive
                        ? 'bg-fb-light dark:bg-fb-blue/20 text-fb-blue'
                        : 'bg-fb-gray dark:bg-fb-dm-hover fb-muted'
                    }`}
                  >
                    {t.count}
                  </span>
                )}
                {isActive && (
                  <span className="absolute bottom-0 left-2 right-2 h-[3px] bg-fb-blue rounded-t-full" />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
