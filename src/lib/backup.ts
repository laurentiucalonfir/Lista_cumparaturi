import { sortCategories, sortShoppingItems } from './romanianSort';
import type { ShoppingCategory, ShoppingItem, ShoppingListBackup } from './types';

function formatTimestamp(ts: ShoppingItem['createdAt']): string | null {
  if (!ts) return null;
  try {
    return ts.toDate().toISOString();
  } catch {
    return null;
  }
}

export function exportShoppingListToJSON(
  items: ShoppingItem[],
  categories: ShoppingCategory[] = []
): string {
  const sorted = sortShoppingItems(items);
  const sortedCats = sortCategories(categories);
  const completedCount = sorted.filter((item) => item.completed).length;

  const backup: ShoppingListBackup = {
    app: 'Coșul Meu',
    version: 2,
    exportedAt: new Date().toISOString(),
    itemCount: sorted.length,
    completedCount,
    categories: sortedCats.map((c) => c.name),
    items: sorted.map((item) => ({
      name: item.name,
      quantity: item.quantity,
      category: item.category || '',
      completed: item.completed,
      createdAt: formatTimestamp(item.createdAt),
      updatedAt: formatTimestamp(item.updatedAt),
    })),
  };

  const dateStamp = new Date().toISOString().slice(0, 10);
  const filename = `cosul-meu-backup-${dateStamp}.json`;

  const blob = new Blob([JSON.stringify(backup, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  return filename;
}
