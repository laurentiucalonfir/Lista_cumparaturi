import { Trash2 } from 'lucide-react';

interface ConfirmClearDialogProps {
  open: boolean;
  count: number;
  busy: boolean;
  onCancel: () => void;
  onConfirm: () => Promise<void>;
}

export function ConfirmClearDialog({
  open,
  count,
  busy,
  onCancel,
  onConfirm,
}: ConfirmClearDialogProps) {
  if (!open) return null;

  const noun = count === 1 ? 'produs bifat' : 'produse bifate';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-stone-950/55 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-clear-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onCancel();
      }}
    >
      <div className="w-full sm:max-w-sm rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#161d28] border-t sm:border border-stone-200/90 dark:border-stone-700/80 p-6 pb-safe shadow-xl">
        <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-stone-200 dark:bg-stone-700 sm:hidden" />

        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 dark:bg-rose-950/55 text-rose-600 dark:text-rose-400">
          <Trash2 className="h-5 w-5" aria-hidden="true" />
        </div>

        <h2
          id="confirm-clear-title"
          className="mt-4 text-lg font-semibold text-stone-900 dark:text-stone-100"
        >
          Ștergi produsele bifate?
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-stone-600 dark:text-stone-300">
          Vor fi eliminate definitiv <strong className="font-semibold text-stone-900 dark:text-stone-100 tabular-nums">{count}</strong> {noun} din lista ta privată.
        </p>

        <div className="mt-6 flex items-center gap-2.5">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="flex-1 min-h-[44px] rounded-xl border border-stone-300/90 dark:border-stone-700 bg-white dark:bg-[#0f141c] px-4 py-2 text-sm font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800 transition-colors cursor-pointer"
          >
            Anulează
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void onConfirm()}
            className="flex-1 min-h-[44px] rounded-xl bg-rose-600 hover:bg-rose-700 dark:bg-rose-600 dark:hover:bg-rose-500 disabled:opacity-50 px-4 py-2 text-sm font-semibold text-white transition-colors cursor-pointer"
          >
            {busy ? 'Se șterge...' : 'Șterge'}
          </button>
        </div>
      </div>
    </div>
  );
}
