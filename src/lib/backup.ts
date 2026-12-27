import { sortShoppingItems } from './romanianSort';
import type { ShoppingItem, ShoppingListBackup } from './types';

function formatTimestamp(ts: ShoppingItem['createdAt']): string | null {
  if (!ts) return null;
  try {
    return ts.toDate().toISOString();
  } catch {
    return null;
  }
}

export function exportShoppingListToJSON(items: ShoppingItem[]): string {
  const sorted = sortShoppingItems(items);
  const completedCount = sorted.filter((item) => item.completed).length;

  const backup: ShoppingListBackup = {
    app: 'Coșul Meu',
    version: 1,
    exportedAt: new Date().toISOString(),
    itemCount: sorted.length,
    completedCount,
    items: sorted.map((item) => ({
      name: item.name,
      quantity: item.quantity,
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
