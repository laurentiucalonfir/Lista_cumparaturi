import {
  MAX_CATEGORY_LENGTH,
  MAX_NAME_LENGTH,
  MAX_QUANTITY_LENGTH,
  type ShoppingCategory,
  type ShoppingItem,
} from './types';

const romanianCollator = new Intl.Collator('ro', {
  sensitivity: 'accent',
  numeric: true,
});

/**
 * Normalizează diacriticele vechi cu sedilă (ş/ţ) la forma standard românească cu virgulă (ș/ț)
 * pentru sortare și grupare alfabetică consecventă.
 */
export function normalizeRomanianText(value: string): string {
  return value
    .replace(/\u015f/g, '\u0219')
    .replace(/\u015e/g, '\u0218')
    .replace(/\u0163/g, '\u021b')
    .replace(/\u0162/g, '\u021a')
    .trim();
}

export function normalizeCategoryName(value: string): string {
  return normalizeRomanianText(value).slice(0, MAX_CATEGORY_LENGTH);
}

export function compareRomanianStrings(a: string, b: string): number {
  const normA = normalizeRomanianText(a).toLocaleLowerCase('ro-RO');
  const normB = normalizeRomanianText(b).toLocaleLowerCase('ro-RO');
  const primary = romanianCollator.compare(normA, normB);
  if (primary !== 0) return primary;
  return romanianCollator.compare(a, b);
}

/**
 * Ordonează strict alfabetic categoriile (A–Z, inclusiv Ă, Â, Î, Ș, Ț).
 */
export function sortCategories(categories: ShoppingCategory[]): ShoppingCategory[] {
  return [...categories].sort((a, b) => {
    const byName = compareRomanianStrings(a.name, b.name);
    if (byName !== 0) return byName;
    return a.id.localeCompare(b.id);
  });
}

/**
 * Ordonează strict alfabetic articolele (A–Z cu suport Ă, Â, Î, Ș, Ț).
 */
export function sortShoppingItems(items: ShoppingItem[]): ShoppingItem[] {
  return [...items].sort((a, b) => {
    const byName = compareRomanianStrings(a.name, b.name);
    if (byName !== 0) return byName;
    const byQty = compareRomanianStrings(a.quantity, b.quantity);
    if (byQty !== 0) return byQty;
    return a.id.localeCompare(b.id);
  });
}

export interface CategoryGroup {
  key: string;
  label: string;
  isUncategorized: boolean;
  items: ShoppingItem[];
}

/**
 * Grupează produsele nebifate pe categorii ordonate strict alfabetic (A–Z),
 * iar în interiorul fiecărei categorii produsele sunt sortate strict alfabetic (A–Z).
 * Produsele fără categorie sunt plasate la finalul secțiunii active sub „Fără categorie”.
 */
export function groupActiveItemsByCategory(
  activeItems: ShoppingItem[],
  knownCategories: ShoppingCategory[] = []
): CategoryGroup[] {
  const canonicalByKey = new Map<string, string>();
  for (const cat of knownCategories) {
    const key = normalizeRomanianText(cat.name).toLocaleLowerCase('ro-RO');
    if (key && !canonicalByKey.has(key)) {
      canonicalByKey.set(key, cat.name);
    }
  }

  const map = new Map<string, { label: string; items: ShoppingItem[] }>();
  const uncategorized: ShoppingItem[] = [];

  for (const item of activeItems) {
    const rawCat = normalizeCategoryName(item.category || '');
    if (!rawCat) {
      uncategorized.push(item);
      continue;
    }
    const key = rawCat.toLocaleLowerCase('ro-RO');
    const canonical = canonicalByKey.get(key) ?? rawCat;
    const bucket = map.get(key);
    if (bucket) {
      bucket.items.push(item);
    } else {
      map.set(key, { label: canonical, items: [item] });
    }
  }

  const namedGroups: CategoryGroup[] = Array.from(map.entries())
    .sort(([, a], [, b]) => compareRomanianStrings(a.label, b.label))
    .map(([key, bucket]) => ({
      key,
      label: bucket.label,
      isUncategorized: false,
      items: sortShoppingItems(bucket.items),
    }));

  if (uncategorized.length > 0) {
    namedGroups.push({
      key: '__uncategorized__',
      label: 'Fără categorie',
      isUncategorized: true,
      items: sortShoppingItems(uncategorized),
    });
  }

  return namedGroups;
}

/**
 * Separă produsele nebifate (sus) de cele cumpărate/bifate (jos),
 * ambele grupuri fiind ordonate strict alfabetic (A–Z, inclusiv Ă, Â, Î, Ș, Ț).
 */
export function partitionAndSortShoppingItems(items: ShoppingItem[]): {
  activeItems: ShoppingItem[];
  completedItems: ShoppingItem[];
} {
  const active: ShoppingItem[] = [];
  const completed: ShoppingItem[] = [];

  for (const item of items) {
    if (item.completed) {
      completed.push(item);
    } else {
      active.push(item);
    }
  }

  return {
    activeItems: sortShoppingItems(active),
    completedItems: sortShoppingItems(completed),
  };
}

export function getRomanianInitial(name: string): string {
  const normalized = normalizeRomanianText(name);
  if (!normalized) return '#';
  const firstChar = Array.from(normalized)[0] ?? '#';
  const upper = firstChar.toLocaleUpperCase('ro-RO');
  return /^[A-ZĂÂÎȘȚ]$/.test(upper) ? upper : '#';
}

export interface LetterGroup {
  letter: string;
  items: ShoppingItem[];
}

export function groupSortedItemsByInitial(sortedItems: ShoppingItem[]): LetterGroup[] {
  const groups: LetterGroup[] = [];
  for (const item of sortedItems) {
    const letter = getRomanianInitial(item.name);
    const last = groups[groups.length - 1];
    if (last && last.letter === letter) {
      last.items.push(item);
    } else {
      groups.push({ letter, items: [item] });
    }
  }
  return groups;
}

/**
 * Permite introducerea rapidă fie separat (Nume + Cantitate), fie combinat:
 * ex. „Pâine – 1 buc” sau „Lapte - 2 L” când câmpul de cantitate este gol.
 */
export function parseQuickAddInput(
  rawName: string,
  rawQuantity: string
): { name: string; quantity: string } {
  let cleanName = normalizeRomanianText(rawName);
  let cleanQuantity = normalizeRomanianText(rawQuantity);

  if (!cleanQuantity) {
    const separatorMatch = cleanName.match(/^(.+?)\s+[–—-]\s+(.+)$/);
    if (separatorMatch) {
      cleanName = separatorMatch[1].trim();
      cleanQuantity = separatorMatch[2].trim();
    }
  }

  return {
    name: cleanName.slice(0, MAX_NAME_LENGTH),
    quantity: cleanQuantity.slice(0, MAX_QUANTITY_LENGTH),
  };
}
