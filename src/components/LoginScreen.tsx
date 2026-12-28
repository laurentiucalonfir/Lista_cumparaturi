import { useState } from 'react';
import { Check, ShoppingBag, ShieldCheck, ArrowDownAZ } from 'lucide-react';
import type { ThemePreference } from '../lib/types';
import { ThemeToggle } from './ThemeToggle';
import { PWAInstallButton } from './PWAInstallButton';
import heroBasketImg from '../assets/images/market_basket_hero_1798410726080.jpg';

interface LoginScreenProps {
  onSignIn: () => Promise<void>;
  signingIn: boolean;
  authError: string | null;
  themePreference: ThemePreference;
  onThemeChange: (next: ThemePreference) => void;
}

const PREVIEW_ITEMS = [
  { name: 'Apă plată', qty: '2 buc', done: false },
  { name: 'Iaurt grecesc', qty: '400 g', done: true },
  { name: 'Înghețată de vanilie', qty: '', done: false },
  { name: 'Pâine cu maia', qty: '1 buc', done: false },
  { name: 'Șuncă de curcan', qty: '200 g', done: true },
  { name: 'Țelină apio', qty: '1 leg', done: false },
];

export function LoginScreen({
  onSignIn,
  signingIn,
  authError,
  themePreference,
  onThemeChange,
}: LoginScreenProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-stone-50 dark:bg-[#0f141c] text-stone-900 dark:text-stone-100">
      <header className="w-full border-b border-stone-200/90 dark:border-stone-800 bg-white/85 dark:bg-[#0f141c]/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-700 text-white">
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="text-base font-bold tracking-tight text-stone-900 dark:text-stone-100">
              Coșul Meu
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton compact />
            <ThemeToggle preference={themePreference} onChange={onThemeChange} />
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center">
        <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            {/* Left column: Value prop + Google Sign-In CTA */}
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-semibold text-teal-800 dark:text-teal-300">
                Listă privată · Ordine A–Z · Mod offline
              </p>
              <h1 className="mt-3 text-3xl sm:text-4xl lg:text-[2.6rem] font-bold tracking-tight leading-[1.15] text-stone-900 dark:text-stone-50 [text-wrap:balance]">
                Cumpărături simple, mereu în ordine alfabetică.
              </h1>
              <p className="mt-4 text-base leading-relaxed text-stone-600 dark:text-stone-300 max-w-lg">
                Adaugi rapid produse cu cantitate opțională, iar lista se sortează automat cu
                diacriticele românești (Ă, Â, Î, Ș, Ț). Când bifezi un produs, acesta rămâne
                exact la locul lui în listă.
              </p>

              <div className="mt-7 flex flex-col sm:flex-row sm:items-center gap-3">
                <button
                  type="button"
                  onClick={() => void onSignIn()}
                  disabled={signingIn}
                  className="min-h-[48px] inline-flex items-center justify-center gap-3 rounded-xl bg-teal-700 hover:bg-teal-800 active:scale-[0.99] dark:bg-teal-700 dark:hover:bg-teal-600 disabled:opacity-60 px-6 py-3 text-sm font-semibold text-white shadow-sm transition-all cursor-pointer whitespace-nowrap"
                >
                  <svg className="h-4.5 w-4.5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#FFFFFF"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#E6EEF8"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#CFE0F2"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                    />
                    <path
                      fill="#FFFFFF"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    />
                  </svg>
                  {signingIn ? 'Se conectează...' : 'Conectează-te cu Google'}
                </button>
              </div>

              {authError && (
                <p
                  role="alert"
                  className="mt-3 text-sm text-rose-700 dark:text-rose-400"
                >
                  {authError}
                </p>
              )}

              <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-4 pt-6 border-t border-stone-200/90 dark:border-stone-800">
                <div className="flex items-start gap-2.5 text-sm text-stone-600 dark:text-stone-300">
                  <ShieldCheck className="h-4 w-4 mt-0.5 shrink-0 text-teal-700 dark:text-teal-300" aria-hidden="true" />
                  <span>Listă privată salvată automat în Cloud Firestore pentru contul tău.</span>
                </div>
                <div className="flex items-start gap-2.5 text-sm text-stone-600 dark:text-stone-300">
                  <ArrowDownAZ className="h-4 w-4 mt-0.5 shrink-0 text-teal-700 dark:text-teal-300" aria-hidden="true" />
                  <span>Sortare nativă A–Z și export JSON oricând pentru backup local.</span>
                </div>
              </div>
            </div>

            {/* Right column: Editorial photography + subtle alphabetical preview */}
            <div className="lg:col-span-6 flex flex-col justify-between gap-4">
              <div className="relative overflow-hidden rounded-2xl border border-stone-200/90 dark:border-stone-700/80 bg-stone-200/70 dark:bg-[#161d28] shadow-xs aspect-[4/3]">
                {!imgFailed ? (
                  <img
                    src={heroBasketImg}
                    alt="Coș textil cu pâine cu maia, verdețuri proaspete, roșii și sticlă de lapte"
                    referrerPolicy="no-referrer"
                    onError={() => setImgFailed(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-teal-900/10 via-stone-100 to-emerald-900/10 dark:from-teal-950/60 dark:via-[#161d28] dark:to-stone-900 p-6 text-center">
                    <ShoppingBag className="h-10 w-10 text-teal-700 dark:text-teal-300" aria-hidden="true" />
                    <p className="mt-3 text-sm font-medium text-stone-700 dark:text-stone-300">
                      Coșul Meu — Liste ordonate A–Z
                    </p>
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-stone-200/90 dark:border-stone-700/80 bg-white dark:bg-[#161d28] shadow-xs overflow-hidden">
                <div className="flex items-center justify-between px-4 py-2.5 bg-stone-100/80 dark:bg-[#1e2736] border-b border-stone-200/80 dark:border-stone-700/70 text-[13px] text-stone-600 dark:text-stone-300">
                  <span>Exemplu ordine A–Z cu diacritice</span>
                  <span className="tabular-nums font-medium">2 / 6 bifate</span>
                </div>
                <ul className="divide-y divide-stone-200/70 dark:divide-stone-800">
                  {PREVIEW_ITEMS.map((item) => (
                    <li
                      key={item.name}
                      className={`flex items-center justify-between gap-3 px-4 py-2 text-sm transition-opacity ${
                        item.done ? 'opacity-60' : ''
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-md border ${
                            item.done
                              ? 'border-teal-700 bg-teal-700 dark:border-teal-500 dark:bg-teal-600 text-white'
                              : 'border-stone-300 dark:border-stone-600'
                          }`}
                          aria-hidden="true"
                        >
                          {item.done && <Check className="h-3 w-3" strokeWidth={3} />}
                        </span>
                        <span
                          className={`truncate ${
                            item.done
                              ? 'line-through text-stone-500 dark:text-stone-400'
                              : 'text-stone-900 dark:text-stone-100 font-medium'
                          }`}
                        >
                          {item.name}
                        </span>
                      </div>
                      {item.qty && (
                        <span
                          className={`text-xs tabular-nums shrink-0 ${
                            item.done
                              ? 'line-through text-stone-500 dark:text-stone-400'
                              : 'text-stone-600 dark:text-stone-300'
                          }`}
                        >
                          {item.qty}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
