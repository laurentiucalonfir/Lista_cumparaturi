import React, { useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import { MAX_NAME_LENGTH, MAX_QUANTITY_LENGTH } from '../lib/types';
import { parseQuickAddInput } from '../lib/romanianSort';

interface QuickAddBarProps {
  onAdd: (name: string, quantity: string) => Promise<void>;
  disabled?: boolean;
  variant: 'desktop-card' | 'mobile-dock' | 'panel';
}

export function QuickAddBar({ onAdd, disabled = false, variant }: QuickAddBarProps) {
  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseQuickAddInput(name, quantity);
    if (!parsed.name || submitting || disabled) return;

    setSubmitting(true);
    try {
      await onAdd(parsed.name, parsed.quantity);
      setName('');
      setQuantity('');
      nameRef.current?.focus();
    } finally {
      setSubmitting(false);
    }
  };

  if (variant === 'desktop-card' || variant === 'panel') {
    const isPanel = variant === 'panel';
    return (
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className={
          isPanel
            ? ''
            : 'rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#141922] p-4'
        }
        aria-label="Adaugă produs nou"
      >
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          Adăugare rapidă
        </h2>
        <div className="mt-3 space-y-2.5">
          <div>
            <label htmlFor="desktop-item-name" className="sr-only">
              Nume produs
            </label>
            <input
              ref={nameRef}
              id="desktop-item-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={MAX_NAME_LENGTH}
              placeholder="Produs (ex. Pâine – 1 buc)"
              autoComplete="off"
              className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0b0f14] px-3.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-teal-600 dark:focus:border-teal-400 focus:ring-2 focus:ring-teal-600/20 dark:focus:ring-teal-400/20 transition-colors"
            />
          </div>
          <div className="flex gap-2">
            <label htmlFor="desktop-item-qty" className="sr-only">
              Cantitate opțională
            </label>
            <input
              id="desktop-item-qty"
              type="text"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              maxLength={MAX_QUANTITY_LENGTH}
              placeholder="Cantitate (opț.)"
              autoComplete="off"
              className="flex-1 min-w-0 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0b0f14] px-3.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-teal-600 dark:focus:border-teal-400 focus:ring-2 focus:ring-teal-600/20 dark:focus:ring-teal-400/20 transition-colors"
            />
            <button
              type="submit"
              disabled={!name.trim() || submitting || disabled}
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 active:scale-[0.98] dark:bg-teal-600 dark:hover:bg-teal-500 disabled:opacity-45 disabled:cursor-not-allowed px-4 text-sm font-semibold text-white transition-all cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Adaugă
            </button>
          </div>
        </div>
      </form>
    );
  }

  return (
    <div className="lg:hidden fixed bottom-0 left-0 right-0 z-30 border-t border-slate-200/90 dark:border-slate-800/90 bg-white/95 dark:bg-[#141922]/95 backdrop-blur-md px-3 pt-2 pb-safe">
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="mx-auto flex max-w-2xl items-center gap-2"
        aria-label="Adaugă produs nou"
      >
        <label htmlFor="mobile-item-name" className="sr-only">
          Nume produs
        </label>
        <input
          ref={nameRef}
          id="mobile-item-name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={MAX_NAME_LENGTH}
          placeholder="Produs (ex. Pâine)"
          autoComplete="off"
          enterKeyHint="next"
          className="flex-[1.6] min-w-0 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0b0f14] px-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-teal-600 dark:focus:border-teal-400 focus:ring-2 focus:ring-teal-600/20"
        />
        <label htmlFor="mobile-item-qty" className="sr-only">
          Cantitate opțională
        </label>
        <input
          id="mobile-item-qty"
          type="text"
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
          maxLength={MAX_QUANTITY_LENGTH}
          placeholder="Cant."
          autoComplete="off"
          enterKeyHint="done"
          className="flex-[0.85] min-w-0 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0b0f14] px-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-teal-600 dark:focus:border-teal-400 focus:ring-2 focus:ring-teal-600/20"
        />
        <button
          type="submit"
          disabled={!name.trim() || submitting || disabled}
          aria-label="Adaugă produs"
          className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl bg-teal-700 hover:bg-teal-800 active:scale-95 dark:bg-teal-600 dark:hover:bg-teal-500 disabled:opacity-45 text-white transition-all cursor-pointer shrink-0"
        >
          <Plus className="h-5 w-5" aria-hidden="true" />
        </button>
      </form>
    </div>
  );
}
