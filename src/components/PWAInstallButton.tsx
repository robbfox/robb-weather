import { useState } from 'react';
import { Download, Share } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
        <h3 className="text-sm font-medium text-slate-900 dark:text-slate-100 mb-2">
          Install Robbcast
        </h3>
        <button
          type="button"
          onClick={install}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-slate-900 text-white hover:bg-slate-800 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400 transition-colors cursor-pointer"
        >
          <Download className="w-4 h-4" />
          Add to Home Screen
        </button>
      </div>
    );
  }

  if (isIOS) {
    return (
      <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-medium text-slate-900 dark:text-slate-100">
              Install on iPhone
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Launch full-screen from your Home Screen
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowIOSGuide((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Share className="w-3.5 h-3.5" />
            {showIOSGuide ? 'Hide steps' : 'How to install'}
          </button>
        </div>

        {showIOSGuide && (
          <ol className="mt-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 space-y-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            <li>
              1. Tap the <strong>Share</strong> icon in Safari&apos;s toolbar.
            </li>
            <li>
              2. Scroll down and tap <strong>Add to Home Screen</strong>.
            </li>
            <li>
              3. Tap <strong>Add</strong> in the top-right corner to install Robbcast.
            </li>
          </ol>
        )}
      </div>
    );
  }

  return null;
}
