import { useEffect, useState } from 'react';
import type { ThemePreference } from '../lib/types';

const STORAGE_KEY = 'cosul-meu-theme';

function getStoredPreference(): ThemePreference {
  if (typeof window === 'undefined') return 'system';
  try {
    const val = window.localStorage.getItem(STORAGE_KEY);
    if (val === 'light' || val === 'dark' || val === 'system') return val;
  } catch {
    // ignore storage errors
  }
  return 'system';
}

function resolveIsDark(pref: ThemePreference): boolean {
  if (pref === 'dark') return true;
  if (pref === 'light') return false;
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export function useTheme() {
  const [preference, setPreferenceState] = useState<ThemePreference>(getStoredPreference);
  const [isDark, setIsDark] = useState<boolean>(() => resolveIsDark(getStoredPreference()));

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');

    const applyTheme = (pref: ThemePreference) => {
      const dark = pref === 'dark' || (pref === 'system' && media.matches);
      setIsDark(dark);
      document.documentElement.classList.toggle('dark', dark);
    };

    applyTheme(preference);

    const handleChange = () => {
      if (preference === 'system') {
        applyTheme('system');
      }
    };

    media.addEventListener('change', handleChange);
    return () => media.removeEventListener('change', handleChange);
  }, [preference]);

  const setPreference = (next: ThemePreference) => {
    setPreferenceState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
  };

  return { preference, setPreference, isDark };
}
