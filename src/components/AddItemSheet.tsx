import React, { useEffect, useRef, useState } from 'react';
import { Plus, X } from 'lucide-react';
import {
  MAX_NAME_LENGTH,
  MAX_QUANTITY_LENGTH,
  type ShoppingCategory,
} from '../lib/types';
import { normalizeCategoryName, parseQuickAddInput } from '../lib/romanianSort';
import { CategorySelect } from './CategorySelect';

interface AddItemSheetProps {
  open: boolean;
  categories: ShoppingCategory[];
  onCreateCategory: (name: string) => Promise<string | null>;
  onClose: () => void;
  onAdd: (name: string, quantity: string, category: string) => Promise<void>;
}

export function AddItemSheet({
  open,
  categories,
  onCreateCategory,
  onClose,
  onAdd,
}: AddItemSheetProps) {
  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState('');
  const [category, setCategory] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const backdropPointerDownRef = useRef(false);

  useEffect(() => {
    if (!open) return;
    setName('');
    setQuantity('');
    setCategory('');
    const id = window.setTimeout(() => inputRef.current?.focus(), 60);
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(id);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseQuickAddInput(name, quantity);
    const cleanCategory = normalizeCategoryName(category);
    if (!parsed.name || submitting) return;

    setSubmitting(true);
    try {
      await onAdd(parsed.name, parsed.quantity, cleanCategory);
      setName('');
      setQuantity('');
      setCategory('');
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-stone-950/55 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-item-title"
      onPointerDown={(e) => {
        backdropPointerDownRef.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        if (backdropPointerDownRef.current && e.target === e.currentTarget && !submitting) {
          onClose();
        }
        backdropPointerDownRef.current = false;
      }}
    >
      <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#191f2e] border-t sm:border border-stone-200/90 dark:border-stone-700/80 p-6 pb-safe shadow-xl">
        <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-stone-200 dark:bg-stone-700 sm:hidden" />

        <div className="flex items-start justify-between gap-4">
          <h2
            id="add-item-title"
            className="text-lg font-semibold text-stone-900 dark:text-stone-100"
          >
            Adăugare rapidă
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Închide"
            className="min-h-[40px] min-w-[40px] -mr-2 -mt-2 inline-flex items-center justify-center rounded-lg text-stone-600 hover:text-stone-900 dark:text-stone-300 dark:hover:text-stone-100 cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-4 space-y-4">
          <div>
            <label
              htmlFor="add-name"
              className="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1.5"
            >
              Nume produs
            </label>
            <input
              ref={inputRef}
              id="add-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={MAX_NAME_LENGTH}
              placeholder="ex. Lapte – 1 L"
              autoComplete="off"
              required
              className="w-full min-h-[44px] rounded-xl border border-stone-300/90 dark:border-stone-700 bg-stone-50 dark:bg-[#111520] px-3.5 text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-500 dark:placeholder:text-stone-400 focus:outline-none focus:border-teal-700 dark:focus:border-teal-400 focus:ring-2 focus:ring-teal-700/20"
            />
          </div>

          <div>
            <label
              htmlFor="add-qty"
              className="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1.5"
            >
              Cantitate (opțional)
            </label>
            <input
              id="add-qty"
              type="text"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              maxLength={MAX_QUANTITY_LENGTH}
              placeholder="ex. 1 buc, 500 g, 2 L"
              autoComplete="off"
              className="w-full min-h-[44px] rounded-xl border border-stone-300/90 dark:border-stone-700 bg-stone-50 dark:bg-[#111520] px-3.5 text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-500 dark:placeholder:text-stone-400 focus:outline-none focus:border-teal-700 dark:focus:border-teal-400 focus:ring-2 focus:ring-teal-700/20"
            />
          </div>

          <CategorySelect
            id="add-category"
            value={category}
            onChange={setCategory}
            categories={categories}
            onCreateCategory={onCreateCategory}
          />

          <div className="flex items-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 min-h-[44px] rounded-xl border border-stone-300/90 dark:border-stone-700 bg-white dark:bg-[#111520] px-4 py-2 text-sm font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800 transition-colors cursor-pointer"
            >
              Anulează
            </button>
            <button
              type="submit"
              disabled={!name.trim() || submitting}
              className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-700 dark:hover:bg-teal-600 disabled:opacity-50 px-4 py-2 text-sm font-semibold text-white transition-colors cursor-pointer"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              {submitting ? 'Se adaugă...' : 'Adaugă'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
