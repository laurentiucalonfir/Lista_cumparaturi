import { useState } from 'react';
import type { ViewMode } from '../lib/types';

const STORAGE_KEY = 'cosul-meu-view-mode';

function getStoredViewMode(): ViewMode {
  if (typeof window === 'undefined') return 'list';
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    if (value === 'list' || value === 'gridline' || value === 'boxes') {
      return value;
    }
  } catch {
    // ignore storage errors
  }
  return 'list';
}

export function useViewMode() {
  const [viewMode, setViewModeState] = useState<ViewMode>(getStoredViewMode);

  const setViewMode = (next: ViewMode) => {
    setViewModeState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
  };

  return { viewMode, setViewMode };
}
