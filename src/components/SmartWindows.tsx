import { SmartInsight } from '../utils/formatters';

interface SmartWindowsProps {
  insights: SmartInsight[];
  periodLabel: string;
}

export function SmartWindows({ insights, periodLabel }: SmartWindowsProps) {
  if (insights.length === 0) return null;

  return (
    <section
      aria-label="Key forecast windows"
      className="w-full max-w-full min-w-0 bg-white dark:bg-[#121B2E] border border-slate-200/90 dark:border-slate-800 rounded-2xl overflow-hidden"
    >
      <div className="px-6 py-3.5 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-4">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          Planning windows
        </h2>
        <span className="text-xs text-slate-500 dark:text-slate-400">
          {periodLabel}
        </span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-100 dark:divide-slate-800/80">
        {insights.map((item) => (
          <div key={item.id} className="px-6 py-4 min-w-0">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {item.title}
            </p>
            <p className="mt-1 font-display text-lg font-semibold text-slate-900 dark:text-slate-50 tabular-nums truncate">
              {item.window}
            </p>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300 tabular-nums leading-relaxed">
              {item.detail}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
