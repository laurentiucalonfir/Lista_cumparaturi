import { useState } from 'react';
import { Download, Share, PlusSquare, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export function PWAInstallButton({ compact = false }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        aria-label="Instalează aplicația"
        className={
          compact
            ? 'min-h-[40px] min-w-[40px] inline-flex items-center justify-center gap-1.5 rounded-lg border border-stone-200/90 dark:border-stone-700/80 bg-white dark:bg-[#161d28] px-2.5 text-xs font-medium text-teal-800 dark:text-teal-300 hover:bg-stone-50 dark:hover:bg-stone-800 transition-colors cursor-pointer whitespace-nowrap shrink-0'
            : 'min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-teal-200 dark:border-teal-800/80 bg-teal-50 dark:bg-teal-950/45 px-4 py-2 text-sm font-medium text-teal-800 dark:text-teal-300 hover:bg-teal-100 dark:hover:bg-teal-900/50 transition-colors cursor-pointer whitespace-nowrap shrink-0'
        }
      >
        <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span className={compact ? 'hidden sm:inline' : ''}>
          {compact ? 'Instalează' : 'Instalează aplicația'}
        </span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          aria-label="Instalează aplicația pe iOS"
          className={
            compact
              ? 'min-h-[40px] min-w-[40px] inline-flex items-center justify-center gap-1.5 rounded-lg border border-stone-200/90 dark:border-stone-700/80 bg-white dark:bg-[#161d28] px-2.5 text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800 transition-colors cursor-pointer whitespace-nowrap shrink-0'
              : 'min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-stone-200/90 dark:border-stone-700/80 bg-white dark:bg-[#161d28] px-4 py-2 text-sm font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800 transition-colors cursor-pointer whitespace-nowrap shrink-0'
          }
        >
          <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className={compact ? 'hidden sm:inline' : ''}>Instalează</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-stone-950/55 backdrop-blur-sm p-0 sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
          >
            <div className="w-full sm:max-w-sm rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#161d28] border-t sm:border border-stone-200/90 dark:border-stone-700/80 p-6 pb-safe shadow-xl">
              <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-stone-200 dark:bg-stone-700 sm:hidden" />
              <div className="flex items-start justify-between gap-4">
                <h2
                  id="ios-install-title"
                  className="text-lg font-semibold text-stone-900 dark:text-stone-100"
                >
                  Instalează pe iPhone sau iPad
                </h2>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Închide"
                  className="min-h-[40px] min-w-[40px] -mr-2 -mt-2 inline-flex items-center justify-center rounded-lg text-stone-600 hover:text-stone-900 dark:text-stone-300 dark:hover:text-stone-100 cursor-pointer"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
              <ol className="mt-4 space-y-3 text-sm text-stone-600 dark:text-stone-300">
                <li className="flex items-start gap-3">
                  <Share className="h-4 w-4 mt-0.5 shrink-0 text-teal-700 dark:text-teal-300" aria-hidden="true" />
                  <span>
                    Apasă butonul <strong className="font-semibold text-stone-900 dark:text-stone-100">Partajare</strong> din bara Safari.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <PlusSquare className="h-4 w-4 mt-0.5 shrink-0 text-teal-700 dark:text-teal-300" aria-hidden="true" />
                  <span>
                    Derulează și alege <strong className="font-semibold text-stone-900 dark:text-stone-100">Adaugă la ecranul principal</strong>.
                  </span>
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-6 w-full min-h-[44px] rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-700 dark:hover:bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors cursor-pointer"
              >
                Am înțeles
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
