import { Check, Pencil, Trash2 } from 'lucide-react';
import type { ShoppingItem } from '../lib/types';

interface ShoppingListItemRowProps {
  item: ShoppingItem;
  showCategory?: boolean;
  onToggle: (item: ShoppingItem) => void;
  onEdit: (item: ShoppingItem) => void;
  onDelete: (item: ShoppingItem) => void;
}

export function ShoppingListItemRow({
  item,
  showCategory = false,
  onToggle,
  onEdit,
  onDelete,
}: ShoppingListItemRowProps) {
  const metaParts: string[] = [];
  if (showCategory && item.category) metaParts.push(item.category);
  if (item.quantity) metaParts.push(item.quantity);

  return (
    <li className="group flex items-center gap-1 px-2 sm:px-3 min-h-[54px] transition-colors hover:bg-slate-50/90 dark:hover:bg-slate-800/35">
      <button
        type="button"
        onClick={() => onToggle(item)}
        aria-pressed={item.completed}
        aria-label={
          item.completed
            ? `Debifează ${item.name}`
            : `Bifează ${item.name}`
        }
        className="flex flex-1 min-w-0 min-h-[48px] items-center gap-3 px-1.5 py-2 text-left cursor-pointer rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 dark:focus-visible:ring-teal-400"
      >
        <span
          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
            item.completed
              ? 'border-teal-700 bg-teal-700 text-white dark:border-teal-500 dark:bg-teal-500'
              : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-[#0b0f14] group-hover:border-teal-600 dark:group-hover:border-teal-400'
          }`}
          aria-hidden="true"
        >
          {item.completed && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
        </span>

        <span
          className={`flex flex-1 min-w-0 items-baseline justify-between gap-3 transition-opacity duration-150 ${
            item.completed ? 'opacity-50' : 'opacity-100'
          }`}
        >
          <span
            className={`text-[15px] leading-snug break-words min-w-0 ${
              item.completed
                ? 'line-through text-slate-500 dark:text-slate-400 font-normal'
                : 'text-slate-900 dark:text-slate-100 font-medium'
            }`}
          >
            {item.name}
          </span>

          {metaParts.length > 0 && (
            <span
              className={`tabular-nums shrink-0 text-right ${
                item.completed
                  ? 'line-through text-slate-400 dark:text-slate-500'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {showCategory && item.category && (
                <span className="text-xs">
                  {item.category}
                  {item.quantity && <span aria-hidden="true"> · </span>}
                </span>
              )}
              {item.quantity && <span className="text-[15px]">{item.quantity}</span>}
            </span>
          )}
        </span>
      </button>

      <div className="flex items-center shrink-0">
        <button
          type="button"
          onClick={() => onEdit(item)}
          aria-label={`Editează ${item.name}`}
          className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:text-slate-500 dark:hover:text-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 dark:focus-visible:ring-teal-400"
        >
          <Pencil className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => onDelete(item)}
          aria-label={`Șterge ${item.name}`}
          className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:text-slate-500 dark:hover:text-rose-400 dark:hover:bg-rose-950/40 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </li>
  );
}
