import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import {
  MAX_NAME_LENGTH,
  MAX_QUANTITY_LENGTH,
  type ShoppingCategory,
  type ShoppingItem,
} from '../lib/types';
import { normalizeCategoryName, normalizeRomanianText } from '../lib/romanianSort';
import { CategorySelect } from './CategorySelect';

interface EditItemSheetProps {
  item: ShoppingItem | null;
  categories: ShoppingCategory[];
  onCreateCategory: (name: string) => Promise<string | null>;
  onClose: () => void;
  onSave: (
    item: ShoppingItem,
    name: string,
    quantity: string,
    category: string
  ) => Promise<void>;
}

interface EditItemSheetContentProps {
  item: ShoppingItem;
  categories: ShoppingCategory[];
  onCreateCategory: (name: string) => Promise<string | null>;
  onClose: () => void;
  onSave: (
    item: ShoppingItem,
    name: string,
    quantity: string,
    category: string
  ) => Promise<void>;
}

function EditItemSheetContent({
  item,
  categories,
  onCreateCategory,
  onClose,
  onSave,
}: EditItemSheetContentProps) {
  const [name, setName] = useState(item.name);
  const [quantity, setQuantity] = useState(item.quantity);
  const [category, setCategory] = useState(item.category || '');
  const [saving, setSaving] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const closePointerDownRef = useRef<'backdrop' | 'close' | 'cancel' | null>(null);

  useEffect(() => {
    const id = window.setTimeout(() => inputRef.current?.focus(), 60);
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(id);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose, saving]);

  const handleGuardedClose = (
    target: 'backdrop' | 'close' | 'cancel',
    e: React.MouseEvent
  ) => {
    const isKeyboard = e.detail === 0;
    const matchedPointer = closePointerDownRef.current === target;
    closePointerDownRef.current = null;
    if (!saving && (isKeyboard || matchedPointer)) {
      onClose();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = normalizeRomanianText(name).slice(0, MAX_NAME_LENGTH);
    const cleanQty = normalizeRomanianText(quantity).slice(0, MAX_QUANTITY_LENGTH);
    const cleanCategory = normalizeCategoryName(category);
    if (!cleanName || saving) return;

    if (
      cleanName === item.name &&
      cleanQty === item.quantity &&
      cleanCategory === (item.category || '')
    ) {
      onClose();
      return;
    }

    setSaving(true);
    try {
      await onSave(item, cleanName, cleanQty, cleanCategory);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-stone-950/55 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-item-title"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) {
          closePointerDownRef.current = 'backdrop';
        }
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          handleGuardedClose('backdrop', e);
        } else {
          closePointerDownRef.current = null;
        }
      }}
    >
      <div
        className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#191f2e] border-t sm:border border-stone-200/90 dark:border-stone-700/80 p-6 pb-safe shadow-xl"
        onPointerDown={() => {
          closePointerDownRef.current = null;
        }}
      >
        <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-stone-200 dark:bg-stone-700 sm:hidden" />

        <div className="flex items-start justify-between gap-4">
          <h2
            id="edit-item-title"
            className="text-lg font-semibold text-stone-900 dark:text-stone-100"
          >
            Editează produsul
          </h2>
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              closePointerDownRef.current = 'close';
            }}
            onClick={(e) => handleGuardedClose('close', e)}
            aria-label="Închide"
            className="min-h-[40px] min-w-[40px] -mr-2 -mt-2 inline-flex items-center justify-center rounded-lg text-stone-600 hover:text-stone-900 dark:text-stone-300 dark:hover:text-stone-100 cursor-pointer touch-manipulation"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-4 space-y-4">
          <div>
            <label
              htmlFor="edit-name"
              className="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1.5"
            >
              Nume produs
            </label>
            <input
              ref={inputRef}
              id="edit-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={MAX_NAME_LENGTH}
              required
              className="w-full min-h-[44px] rounded-xl border border-stone-300/90 dark:border-stone-700 bg-stone-50 dark:bg-[#111520] px-3.5 text-sm text-stone-900 dark:text-stone-100 focus:outline-none focus:border-teal-700 dark:focus:border-teal-400 focus:ring-2 focus:ring-teal-700/20"
            />
          </div>

          <div>
            <label
              htmlFor="edit-qty"
              className="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1.5"
            >
              Cantitate (opțional)
            </label>
            <input
              id="edit-qty"
              type="text"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              maxLength={MAX_QUANTITY_LENGTH}
              placeholder="ex. 1 buc, 500 g, 2 L"
              className="w-full min-h-[44px] rounded-xl border border-stone-300/90 dark:border-stone-700 bg-stone-50 dark:bg-[#111520] px-3.5 text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-500 dark:placeholder:text-stone-400 focus:outline-none focus:border-teal-700 dark:focus:border-teal-400 focus:ring-2 focus:ring-teal-700/20"
            />
          </div>

          <CategorySelect
            id="edit-category"
            value={category}
            onChange={setCategory}
            categories={categories}
            onCreateCategory={onCreateCategory}
          />

          <div className="flex items-center gap-2.5 pt-2">
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                closePointerDownRef.current = 'cancel';
              }}
              onClick={(e) => handleGuardedClose('cancel', e)}
              className="flex-1 min-h-[44px] rounded-xl border border-stone-300/90 dark:border-stone-700 bg-white dark:bg-[#111520] px-4 py-2 text-sm font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800 transition-colors cursor-pointer touch-manipulation"
            >
              Anulează
            </button>
            <button
              type="submit"
              disabled={!name.trim() || saving}
              className="flex-1 min-h-[44px] rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-700 dark:hover:bg-teal-600 disabled:opacity-50 px-4 py-2 text-sm font-semibold text-white transition-colors cursor-pointer touch-manipulation"
            >
              {saving ? 'Se salvează...' : 'Salvează'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function EditItemSheet({
  item,
  categories,
  onCreateCategory,
  onClose,
  onSave,
}: EditItemSheetProps) {
  if (!item || typeof document === 'undefined') return null;

  return createPortal(
    <EditItemSheetContent
      key={item.id}
      item={item}
      categories={categories}
      onCreateCategory={onCreateCategory}
      onClose={onClose}
      onSave={onSave}
    />,
    document.body
  );
}
