import { useRef, useState } from 'react';
import { Check, Plus, X } from 'lucide-react';
import { MAX_CATEGORY_LENGTH, type ShoppingCategory } from '../lib/types';
import { normalizeCategoryName, normalizeRomanianText } from '../lib/romanianSort';

interface CategorySelectProps {
  id: string;
  value: string;
  onChange: (next: string) => void;
  categories: ShoppingCategory[];
  onCreateCategory: (name: string) => Promise<string | null>;
}

export function CategorySelect({
  id,
  value,
  onChange,
  categories,
  onCreateCategory,
}: CategorySelectProps) {
  const [addingNew, setAddingNew] = useState(false);
  const [newName, setNewName] = useState('');
  const [creating, setCreating] = useState(false);
  const newInputRef = useRef<HTMLInputElement>(null);

  const valueKey = normalizeRomanianText(value).toLocaleLowerCase('ro-RO');
  const hasValueInList =
    !value ||
    categories.some(
      (cat) => normalizeRomanianText(cat.name).toLocaleLowerCase('ro-RO') === valueKey
    );

  const handleOpenNew = () => {
    setNewName('');
    setAddingNew(true);
    window.setTimeout(() => newInputRef.current?.focus(), 30);
  };

  const handleConfirmNew = async () => {
    const clean = normalizeCategoryName(newName);
    if (!clean || creating) return;
    setCreating(true);
    try {
      const createdName = await onCreateCategory(clean);
      if (createdName) {
        onChange(createdName);
        setAddingNew(false);
        setNewName('');
      }
    } finally {
      setCreating(false);
    }
  };

  return (
    <div>
      <label
        htmlFor={id}
        className="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1.5"
      >
        Categorie (opțional)
      </label>

      {!addingNew ? (
        <div className="flex items-center gap-2">
          <select
            id={id}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="flex-1 min-w-0 min-h-[44px] rounded-xl border border-stone-300/90 dark:border-stone-700 bg-stone-50 dark:bg-[#111520] px-3 text-sm text-stone-900 dark:text-stone-100 focus:outline-none focus:border-teal-700 dark:focus:border-teal-400 focus:ring-2 focus:ring-teal-700/20"
          >
            <option value="">Fără categorie</option>
            {!hasValueInList && value && (
              <option value={value}>{value}</option>
            )}
            {categories.map((cat) => (
              <option key={cat.id} value={cat.name}>
                {cat.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleOpenNew}
            title="Adaugă categorie nouă"
            aria-label="Adaugă categorie nouă"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-stone-300/90 dark:border-stone-700 bg-white dark:bg-[#111520] text-teal-700 dark:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950/40 transition-colors cursor-pointer shrink-0"
          >
            <Plus className="h-4.5 w-4.5" aria-hidden="true" />
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <input
            ref={newInputRef}
            id={id}
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void handleConfirmNew();
              } else if (e.key === 'Escape') {
                e.preventDefault();
                setAddingNew(false);
              }
            }}
            maxLength={MAX_CATEGORY_LENGTH}
            placeholder="ex. Lactate"
            autoComplete="off"
            className="flex-1 min-w-0 min-h-[44px] rounded-xl border border-teal-600 dark:border-teal-500 bg-stone-50 dark:bg-[#111520] px-3.5 text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-500 dark:placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
          />
          <button
            type="button"
            disabled={!newName.trim() || creating}
            onClick={() => void handleConfirmNew()}
            aria-label="Salvează categoria"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-700 dark:hover:bg-teal-600 disabled:opacity-45 text-white transition-colors cursor-pointer shrink-0"
          >
            <Check className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setAddingNew(false)}
            aria-label="Anulează categoria nouă"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-stone-300/90 dark:border-stone-700 bg-white dark:bg-[#111520] text-stone-600 hover:text-stone-900 dark:text-stone-300 dark:hover:text-stone-100 transition-colors cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
