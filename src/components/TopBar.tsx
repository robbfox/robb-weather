interface TopBarProps {
  onOpenLocations: () => void;
  hasCustomHome: boolean;
}

export function TopBar({ onOpenLocations, hasCustomHome }: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 safe-pt border-b border-slate-200/80 dark:border-slate-800/80 bg-[#F4F6F9]/90 dark:bg-[#0B1220]/90 backdrop-blur-md">
      <div className="max-w-6xl mx-auto safe-px h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single clean wordmark */}
        <a
          href="#top"
          className="font-display text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 rounded"
        >
          Homecast
        </a>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300" aria-label="Primary navigation">
          <a
            href="#overview"
            className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 rounded"
          >
            Overview
          </a>
          <a
            href="#days"
            className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 rounded"
          >
            Three Days
          </a>
          <a
            href="#chart"
            className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 rounded"
          >
            Trends
          </a>
          <a
            href="#hourly"
            className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 rounded"
          >
            Hourly
          </a>
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenLocations}
            className="px-4 py-2 text-sm font-medium rounded-lg bg-slate-900 text-white hover:bg-slate-800 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#0B1220] cursor-pointer"
          >
            {hasCustomHome ? 'Manage Home' : 'Set Home'}
          </button>
        </div>
      </div>
    </header>
  );
}
