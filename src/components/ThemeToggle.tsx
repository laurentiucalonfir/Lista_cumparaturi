import { Monitor, Moon, Sun } from 'lucide-react';
import type { ThemePreference } from '../lib/types';

interface ThemeToggleProps {
  preference: ThemePreference;
  onChange: (next: ThemePreference) => void;
}

const CYCLE_ORDER: ThemePreference[] = ['system', 'light', 'dark'];

const LABELS: Record<ThemePreference, string> = {
  system: 'Temă automată (sistem)',
  light: 'Temă luminoasă',
  dark: 'Temă întunecată',
};

export function ThemeToggle({ preference, onChange }: ThemeToggleProps) {
  const handleCycle = () => {
    const idx = CYCLE_ORDER.indexOf(preference);
    const next = CYCLE_ORDER[(idx + 1) % CYCLE_ORDER.length];
    onChange(next);
  };

  return (
    <button
      type="button"
      onClick={handleCycle}
      title={LABELS[preference]}
      aria-label={`${LABELS[preference]}. Apasă pentru schimbare.`}
      className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg text-stone-600 hover:text-stone-900 hover:bg-stone-200/70 dark:text-stone-300 dark:hover:text-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 dark:focus-visible:ring-teal-400"
    >
      {preference === 'system' && <Monitor className="h-4.5 w-4.5" aria-hidden="true" />}
      {preference === 'light' && <Sun className="h-4.5 w-4.5" aria-hidden="true" />}
      {preference === 'dark' && <Moon className="h-4.5 w-4.5" aria-hidden="true" />}
    </button>
  );
}
