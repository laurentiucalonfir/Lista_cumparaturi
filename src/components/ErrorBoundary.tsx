import React from 'react';
import { RefreshCw, AlertCircle } from 'lucide-react';
import { firebaseProjectId, firestoreDatabaseId } from '../lib/firebase';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
  isQuotaError: boolean;
  isPermissionError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = {
      hasError: false,
      message: '',
      isQuotaError: false,
      isPermissionError: false,
    };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let message = error?.message || 'A apărut o eroare neașteptată.';
    let isQuotaError = false;
    let isPermissionError = false;

    try {
      const parsed = JSON.parse(message) as { error?: string; operationType?: string; path?: string };
      if (parsed && typeof parsed.error === 'string') {
        const lower = parsed.error.toLowerCase();
        if (lower.includes('quota exceeded')) {
          isQuotaError = true;
          message =
            'Limita zilnică gratuită pentru baza de date a fost atinsă. Aceasta se va reseta mâine dimineață.';
        } else if (lower.includes('permission') || lower.includes('insufficient')) {
          isPermissionError = true;
          message =
            'Nu ai permisiunea necesară pentru această acțiune. Verifică faptul că ești conectat cu un cont Google verificat.';
        } else {
          message = parsed.error;
        }
      }
    } catch {
      if (message.toLowerCase().includes('quota exceeded')) {
        isQuotaError = true;
        message =
          'Limita zilnică gratuită pentru baza de date a fost atinsă. Aceasta se va reseta mâine dimineață.';
      }
    }

    return {
      hasError: true,
      message,
      isQuotaError,
      isPermissionError,
    };
  }

  componentDidCatch(error: Error) {
    console.error('ErrorBoundary caught error:', error);
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const upgradeUrl = `https://console.firebase.google.com/project/${firebaseProjectId}/firestore/databases/${firestoreDatabaseId}/data?openUpgradeDialog=true`;

    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-50 dark:bg-[#111520] px-4 py-12 text-stone-900 dark:text-stone-100">
        <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#191f2e] border border-stone-200/90 dark:border-stone-700/80 p-6 sm:p-8 shadow-sm">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-50 dark:bg-rose-950/55 text-rose-600 dark:text-rose-400">
            <AlertCircle className="h-5 w-5" aria-hidden="true" />
          </div>
          <h1 className="mt-5 text-xl font-semibold tracking-tight text-stone-900 dark:text-stone-100">
            {this.state.isQuotaError
              ? 'Limită zilnică atinsă'
              : this.state.isPermissionError
                ? 'Acces restricționat'
                : 'A apărut o problemă'}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-stone-600 dark:text-stone-300">
            {this.state.message}
          </p>

          {this.state.isQuotaError && (
            <a
              href={upgradeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-block text-sm font-medium text-teal-800 dark:text-teal-300 hover:underline"
            >
              Deschide consola Firebase pentru detalii despre cotă
            </a>
          )}

          <button
            type="button"
            onClick={this.handleReload}
            className="mt-6 w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-700 dark:hover:bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Reîncarcă aplicația
          </button>
        </div>
      </div>
    );
  }
}
