import type { Timestamp } from 'firebase/firestore';

// Synchronized verbatim with firebase-blueprint.json
export const MAX_NAME_LENGTH = 120;
export const MAX_QUANTITY_LENGTH = 60;
export const MAX_CATEGORY_LENGTH = 60;
export const MAX_DISPLAY_NAME_LENGTH = 120;
export const ID_PATTERN = /^[a-zA-Z0-9_\-]+$/;

export interface ShoppingCategory {
  id: string;
  userId: string;
  name: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface ShoppingItem {
  id: string;
  userId: string;
  name: string;
  quantity: string;
  category: string;
  completed: boolean;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export type ThemePreference = 'system' | 'light' | 'dark';

export type ViewMode = 'list' | 'gridline' | 'boxes';

export type ToastKind = 'success' | 'info' | 'error';

export interface ToastMessage {
  id: number;
  text: string;
  kind: ToastKind;
}

export interface ShoppingListBackup {
  app: string;
  version: number;
  exportedAt: string;
  itemCount: number;
  completedCount: number;
  categories?: string[];
  items: Array<{
    name: string;
    quantity: string;
    category: string;
    completed: boolean;
    createdAt: string | null;
    updatedAt: string | null;
  }>;
}
