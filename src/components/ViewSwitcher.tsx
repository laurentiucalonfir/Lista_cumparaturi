import { Grid3x3, LayoutGrid, List } from 'lucide-react';
import type { ViewMode } from '../lib/types';

interface ViewSwitcherProps {
  value: ViewMode;
  onChange: (mode: ViewMode) => void;
}

const VIEW_OPTIONS: ReadonlyArray<{
  mode: ViewMode;
  label: string;
  Icon: typeof List;
  thumbTranslate: string;
}> = [
  {
    mode: 'list',
    label: 'List',
    Icon: List,
    thumbTranslate: 'translate-x-0',
  },
  {
    mode: 'gridline',
    label: 'Gridline',
    Icon: Grid3x3,
    thumbTranslate: 'translate-x-full',
  },
  {
    mode: 'boxes',
    label: 'Boxes',
    Icon: LayoutGrid,
    thumbTranslate: 'translate-x-[200%]',
  },
];

export function ViewSwitcher({ value, onChange }: ViewSwitcherProps) {
  const activeOption =
    VIEW_OPTIONS.find((option) => option.mode === value) ?? VIEW_OPTIONS[0];

  return (
    <div
      role="group"
      aria-label="Mod de afișare"
      className="relative grid h-[44px] grid-cols-3 items-center rounded-xl border border-stone-200/90 dark:border-stone-700/80 bg-stone-200/65 dark:bg-[#191f2e] p-1 shrink-0"
    >
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute top-1 bottom-1 left-1 w-[calc((100%-8px)/3)] rounded-lg bg-white dark:bg-[#2d374f] shadow-sm transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${activeOption.thumbTranslate}`}
      />

      {VIEW_OPTIONS.map(({ mode, label, Icon }) => {
        const isActive = value === mode;

        return (
          <button
            key={mode}
            type="button"
            onClick={() => onChange(mode)}
            aria-pressed={isActive}
            aria-label={label}
            title={label}
            className={`relative z-10 inline-flex h-[34px] min-w-[42px] sm:min-w-0 items-center justify-center gap-1.5 rounded-lg px-2 sm:px-3 text-xs whitespace-nowrap cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 dark:focus-visible:ring-teal-400 ${
              isActive
                ? 'font-semibold text-teal-800 dark:text-teal-300'
                : 'font-medium text-stone-600 hover:text-stone-900 dark:text-stone-300 dark:hover:text-stone-100'
            }`}
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">{label}</span>
          </button>
        );
      })}
    </div>
  );
}
