import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import {
  Check,
  CheckCheck,
  Download,
  LogOut,
  Menu,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  ShoppingBag,
  Trash2,
  WifiOff,
  X,
} from 'lucide-react';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from './lib/firebase';
import {
  groupActiveItemsByCategory,
  normalizeCategoryName,
  normalizeRomanianText,
  partitionAndSortShoppingItems,
  sortCategories,
  sortShoppingItems,
} from './lib/romanianSort';
import { exportShoppingListToJSON } from './lib/backup';
import {
  MAX_CATEGORY_LENGTH,
  MAX_DISPLAY_NAME_LENGTH,
  type ShoppingCategory,
  type ShoppingItem,
  type ToastKind,
  type ToastMessage,
} from './lib/types';
import { useTheme } from './hooks/useTheme';
import { useViewMode } from './hooks/useViewMode';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { ThemeToggle } from './components/ThemeToggle';
import { ViewSwitcher } from './components/ViewSwitcher';
import { PWAInstallButton } from './components/PWAInstallButton';
import { LoginScreen } from './components/LoginScreen';
import { AddItemSheet } from './components/AddItemSheet';
import { ShoppingListItemRow, type ItemActionType } from './components/ShoppingListItemRow';
import { EditItemSheet } from './components/EditItemSheet';
import { ConfirmClearDialog } from './components/ConfirmClearDialog';

const ITEM_QUERY_LIMIT = 500;
const CATEGORY_QUERY_LIMIT = 100;

function formatLastSaved(date: Date): string {
  return date.toLocaleTimeString('ro-RO', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function App() {
  const { preference: themePreference, setPreference: setThemePreference } = useTheme();
  const { viewMode, setViewMode } = useViewMode();
  const isOnline = useOnlineStatus();

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [items, setItems] = useState<ShoppingItem[]>([]);
  const [categories, setCategories] = useState<ShoppingCategory[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [listError, setListError] = useState<Error | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);
  const [pendingSync, setPendingSync] = useState(false);

  const [editingItem, setEditingItem] = useState<ShoppingItem | null>(null);
  const [pendingAction, setPendingAction] = useState<{
    type: ItemActionType;
    item: ShoppingItem;
  } | null>(null);
  const [actionBusy, setActionBusy] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [batchBusy, setBatchBusy] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  // Category management state inside side menu
  const [newCategoryName, setNewCategoryName] = useState('');
  const [categoryBusy, setCategoryBusy] = useState(false);
  const [renamingCategoryId, setRenamingCategoryId] = useState<string | null>(null);
  const [renamingCategoryValue, setRenamingCategoryValue] = useState('');

  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const toastIdRef = useRef(0);

  if (listError) {
    throw listError;
  }

  const showToast = useCallback((text: string, kind: ToastKind = 'success') => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastIdRef.current += 1;
    setToast({ id: toastIdRef.current, text, kind });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 2400);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!menuOpen && !pendingAction) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (pendingAction && !actionBusy) {
          setPendingAction(null);
        } else if (menuOpen) {
          setMenuOpen(false);
          setRenamingCategoryId(null);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [menuOpen, pendingAction, actionBusy]);

  // Ensure parent profile doc exists without unnecessary repeat writes
  const ensureUserProfile = useCallback(async (currentUser: User) => {
    const uid = currentUser.uid;
    const profilePath = `users/${uid}`;
    const displayName = (currentUser.displayName || '').trim().slice(0, MAX_DISPLAY_NAME_LENGTH);
    try {
      const profileRef = doc(db, 'users', uid);
      const snap = await getDoc(profileRef);
      if (!snap.exists()) {
        await setDoc(profileRef, {
          userId: uid,
          displayName,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else if (snap.data().displayName !== displayName) {
        await updateDoc(profileRef, {
          displayName,
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, profilePath);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      if (!currentUser) {
        setItems([]);
        setCategories([]);
        setLoadingList(false);
      }
    });
    return unsubscribe;
  }, []);

  const uid = user?.uid ?? null;

  useEffect(() => {
    if (!authReady || !uid || !user) return;
    void ensureUserProfile(user).catch((err) => {
      setListError(err instanceof Error ? err : new Error(String(err)));
    });
  }, [authReady, uid, user, ensureUserProfile]);

  useEffect(() => {
    if (!authReady || !uid) return;
    setLoadingList(true);
    const collectionPath = `users/${uid}/items`;
    const itemsQuery = query(
      collection(db, 'users', uid, 'items'),
      where('userId', '==', uid),
      limit(ITEM_QUERY_LIMIT)
    );

    const unsubscribe = onSnapshot(
      itemsQuery,
      (snapshot) => {
        const nextItems: ShoppingItem[] = snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          return {
            id: docSnap.id,
            userId: String(data.userId ?? uid),
            name: String(data.name ?? ''),
            quantity: String(data.quantity ?? ''),
            category: String(data.category ?? ''),
            completed: Boolean(data.completed),
            createdAt: (data.createdAt as Timestamp | null) ?? null,
            updatedAt: (data.updatedAt as Timestamp | null) ?? null,
          };
        });
        setItems(sortShoppingItems(nextItems));
        setPendingSync(snapshot.metadata.hasPendingWrites);
        setLoadingList(false);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, collectionPath);
        } catch (wrapped) {
          setListError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      }
    );

    return unsubscribe;
  }, [authReady, uid]);

  useEffect(() => {
    if (!authReady || !uid) return;
    const catPath = `users/${uid}/categories`;
    const catQuery = query(
      collection(db, 'users', uid, 'categories'),
      where('userId', '==', uid),
      limit(CATEGORY_QUERY_LIMIT)
    );

    const unsubscribe = onSnapshot(
      catQuery,
      (snapshot) => {
        const nextCats: ShoppingCategory[] = snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          return {
            id: docSnap.id,
            userId: String(data.userId ?? uid),
            name: String(data.name ?? ''),
            createdAt: (data.createdAt as Timestamp | null) ?? null,
            updatedAt: (data.updatedAt as Timestamp | null) ?? null,
          };
        });
        setCategories(sortCategories(nextCats));
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, catPath);
        } catch (wrapped) {
          setListError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      }
    );

    return unsubscribe;
  }, [authReady, uid]);

  const handleSignIn = async () => {
    setAuthError(null);
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const code = (error as { code?: string })?.code ?? '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setAuthError(null);
      } else if (code === 'auth/popup-blocked') {
        setAuthError(
          'Fereastra de conectare a fost blocată de browser. Permite ferestrele pop-up și încearcă din nou.'
        );
      } else {
        setAuthError('Conectarea cu Google nu a reușit. Te rugăm să încerci din nou.');
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      setSearchQuery('');
      setLastSavedAt(null);
      setMenuOpen(false);
    } catch {
      showToast('Deconectarea nu a reușit.', 'error');
    }
  };

  const handleCreateCategory = useCallback(
    async (rawName: string): Promise<string | null> => {
      if (!uid) return null;
      const cleanName = normalizeCategoryName(rawName);
      if (!cleanName) return null;

      const key = cleanName.toLocaleLowerCase('ro-RO');
      const existing = categories.find(
        (cat) => normalizeRomanianText(cat.name).toLocaleLowerCase('ro-RO') === key
      );
      if (existing) {
        showToast(`Categoria „${existing.name}” există deja`, 'info');
        return existing.name;
      }

      if (categories.length >= CATEGORY_QUERY_LIMIT) {
        showToast(`Ai atins limita de ${CATEGORY_QUERY_LIMIT} categorii`, 'error');
        return null;
      }

      const path = `users/${uid}/categories`;
      try {
        await addDoc(collection(db, 'users', uid, 'categories'), {
          userId: uid,
          name: cleanName,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setLastSavedAt(new Date());
        showToast(`Categorie adăugată: ${cleanName}`);
        return cleanName;
      } catch (error) {
        try {
          handleFirestoreError(error, OperationType.CREATE, path);
        } catch (wrapped) {
          setListError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
        return null;
      }
    },
    [uid, categories, showToast]
  );

  const handleRenameCategory = async (category: ShoppingCategory, rawNextName: string) => {
    if (!uid || categoryBusy) return;
    const cleanNext = normalizeCategoryName(rawNextName);
    if (!cleanNext) return;

    if (cleanNext === category.name) {
      setRenamingCategoryId(null);
      return;
    }

    const nextKey = cleanNext.toLocaleLowerCase('ro-RO');
    const duplicate = categories.find(
      (cat) =>
        cat.id !== category.id &&
        normalizeRomanianText(cat.name).toLocaleLowerCase('ro-RO') === nextKey
    );
    if (duplicate) {
      showToast(`Există deja o categorie numită „${duplicate.name}”`, 'info');
      return;
    }

    setCategoryBusy(true);
    const oldKey = normalizeRomanianText(category.name).toLocaleLowerCase('ro-RO');
    const path = `users/${uid}/categories/${category.id}`;
    try {
      const affectedItems = items
        .filter((it) => normalizeRomanianText(it.category || '').toLocaleLowerCase('ro-RO') === oldKey)
        .slice(0, 480);

      const batch = writeBatch(db);
      batch.update(doc(db, 'users', uid, 'categories', category.id), {
        name: cleanNext,
        updatedAt: serverTimestamp(),
      });
      for (const item of affectedItems) {
        batch.update(doc(db, 'users', uid, 'items', item.id), {
          category: cleanNext,
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
      setRenamingCategoryId(null);
      setLastSavedAt(new Date());
      showToast(`Categorie redenumită: ${cleanNext}`);
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.UPDATE, path);
      } catch (wrapped) {
        setListError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    } finally {
      setCategoryBusy(false);
    }
  };

  const handleDeleteCategory = async (category: ShoppingCategory) => {
    if (!uid || categoryBusy) return;
    setCategoryBusy(true);
    const oldKey = normalizeRomanianText(category.name).toLocaleLowerCase('ro-RO');
    const path = `users/${uid}/categories/${category.id}`;
    try {
      const affectedItems = items
        .filter((it) => normalizeRomanianText(it.category || '').toLocaleLowerCase('ro-RO') === oldKey)
        .slice(0, 480);

      const batch = writeBatch(db);
      for (const item of affectedItems) {
        batch.update(doc(db, 'users', uid, 'items', item.id), {
          category: '',
          updatedAt: serverTimestamp(),
        });
      }
      batch.delete(doc(db, 'users', uid, 'categories', category.id));
      await batch.commit();
      if (renamingCategoryId === category.id) {
        setRenamingCategoryId(null);
      }
      setLastSavedAt(new Date());
      showToast(`Categorie ștearsă: ${category.name}`, 'info');
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.DELETE, path);
      } catch (wrapped) {
        setListError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    } finally {
      setCategoryBusy(false);
    }
  };

  const handleAddItem = async (name: string, quantity: string, category: string) => {
    if (!uid) return;
    const path = `users/${uid}/items`;
    try {
      await addDoc(collection(db, 'users', uid, 'items'), {
        userId: uid,
        name,
        quantity,
        category,
        completed: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setLastSavedAt(new Date());
      showToast(`Salvat automat: ${name}`);
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.CREATE, path);
      } catch (wrapped) {
        setListError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  };

  const handleToggleItem = async (item: ShoppingItem) => {
    if (!uid) return;
    const path = `users/${uid}/items/${item.id}`;
    const nextCompleted = !item.completed;
    try {
      await updateDoc(doc(db, 'users', uid, 'items', item.id), {
        completed: nextCompleted,
        updatedAt: serverTimestamp(),
      });
      setLastSavedAt(new Date());
      showToast(nextCompleted ? 'Bifat · salvat automat' : 'Debifat · salvat automat', 'info');
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.UPDATE, path);
      } catch (wrapped) {
        setListError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  };

  const handleSaveEdit = async (
    item: ShoppingItem,
    name: string,
    quantity: string,
    category: string
  ) => {
    if (!uid) return;
    const path = `users/${uid}/items/${item.id}`;
    try {
      await updateDoc(doc(db, 'users', uid, 'items', item.id), {
        name,
        quantity,
        category,
        updatedAt: serverTimestamp(),
      });
      setLastSavedAt(new Date());
      showToast('Modificare salvată automat');
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.UPDATE, path);
      } catch (wrapped) {
        setListError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  };

  const handleDeleteItem = async (item: ShoppingItem) => {
    if (!uid) return;
    const path = `users/${uid}/items/${item.id}`;
    try {
      await deleteDoc(doc(db, 'users', uid, 'items', item.id));
      setLastSavedAt(new Date());
      showToast(`Șters: ${item.name}`, 'info');
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.DELETE, path);
      } catch (wrapped) {
        setListError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  };

  const handleCloseEdit = useCallback(() => {
    setEditingItem(null);
  }, []);

  const handleConfirmEdit = useCallback((item: ShoppingItem) => {
    setPendingAction(null);
    setEditingItem(item);
  }, []);

  const handleConfirmDelete = async (item: ShoppingItem) => {
    if (actionBusy) return;
    setActionBusy(true);
    try {
      await handleDeleteItem(item);
      setPendingAction(null);
    } finally {
      setActionBusy(false);
    }
  };

  const handleCancelPendingAction = useCallback(() => {
    if (!actionBusy) setPendingAction(null);
  }, [actionBusy]);

  const completedItems = useMemo(
    () => items.filter((item) => item.completed),
    [items]
  );

  const handleUncheckAll = async () => {
    if (!uid || completedItems.length === 0 || batchBusy) return;
    setBatchBusy(true);
    const path = `users/${uid}/items`;
    try {
      const chunk = completedItems.slice(0, 490);
      const batch = writeBatch(db);
      for (const item of chunk) {
        batch.update(doc(db, 'users', uid, 'items', item.id), {
          completed: false,
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
      setLastSavedAt(new Date());
      showToast('Toate produsele au fost debifate');
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.UPDATE, path);
      } catch (wrapped) {
        setListError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    } finally {
      setBatchBusy(false);
    }
  };

  const handleClearCompleted = async () => {
    if (!uid || completedItems.length === 0 || batchBusy) return;
    setBatchBusy(true);
    const path = `users/${uid}/items`;
    try {
      const chunk = completedItems.slice(0, 490);
      const batch = writeBatch(db);
      for (const item of chunk) {
        batch.delete(doc(db, 'users', uid, 'items', item.id));
      }
      await batch.commit();
      setConfirmClearOpen(false);
      setLastSavedAt(new Date());
      showToast(
        chunk.length === 1
          ? '1 produs bifat a fost șters'
          : `${chunk.length} produse bifate au fost șterse`,
        'info'
      );
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.DELETE, path);
      } catch (wrapped) {
        setListError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    } finally {
      setBatchBusy(false);
    }
  };

  const handleExportJSON = () => {
    if (items.length === 0 && categories.length === 0) {
      showToast('Lista este goală — nimic de exportat.', 'info');
      return;
    }
    try {
      const filename = exportShoppingListToJSON(items, categories);
      showToast(`Backup descărcat: ${filename}`);
    } catch {
      showToast('Nu s-a putut genera fișierul JSON.', 'error');
    }
  };

  const filteredItems = useMemo(() => {
    const q = normalizeRomanianText(searchQuery).toLocaleLowerCase('ro-RO');
    if (!q) return items;
    return items.filter((item) => {
      const normName = normalizeRomanianText(item.name).toLocaleLowerCase('ro-RO');
      const normQty = normalizeRomanianText(item.quantity).toLocaleLowerCase('ro-RO');
      const normCat = normalizeRomanianText(item.category || '').toLocaleLowerCase('ro-RO');
      return normName.includes(q) || normQty.includes(q) || normCat.includes(q);
    });
  }, [items, searchQuery]);

  const { activeItems, completedItems: completedFilteredItems } = useMemo(
    () => partitionAndSortShoppingItems(filteredItems),
    [filteredItems]
  );

  const activeCategoryGroups = useMemo(
    () => groupActiveItemsByCategory(activeItems, categories),
    [activeItems, categories]
  );

  const hasAnyActiveCategory = useMemo(
    () => activeCategoryGroups.some((g) => !g.isUncategorized),
    [activeCategoryGroups]
  );

  const itemCountByCategoryKey = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of items) {
      const key = normalizeRomanianText(item.category || '').toLocaleLowerCase('ro-RO');
      if (key) {
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
    }
    return counts;
  }, [items]);

  const totalCount = items.length;
  const completedCount = completedItems.length;
  const remainingCount = totalCount - completedCount;
  const progressPct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-50 dark:bg-[#0f141c] text-stone-600 dark:text-stone-300">
        <div className="flex flex-col items-center gap-3">
          <div className="h-7 w-7 animate-spin rounded-full border-2 border-stone-200 dark:border-stone-700 border-t-teal-700 dark:border-t-teal-400" />
          <span className="text-sm">Se încarcă...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <LoginScreen
        onSignIn={handleSignIn}
        signingIn={signingIn}
        authError={authError}
        themePreference={themePreference}
        onThemeChange={setThemePreference}
      />
    );
  }

  const userDisplay = user.displayName || user.email || 'Cont Google';

  return (
    <div className="min-h-screen flex flex-col bg-stone-50 dark:bg-[#0f141c] text-stone-900 dark:text-stone-100">
      {/* Compact sticky header */}
      <header className="sticky top-0 z-30 border-b border-stone-200/90 dark:border-stone-800 bg-white/90 dark:bg-[#0f141c]/90 backdrop-blur-md pt-safe">
        <div className="mx-auto flex h-[52px] lg:h-14 max-w-4xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
            <span className="flex h-7 w-7 lg:h-8 lg:w-8 items-center justify-center rounded-lg bg-teal-700 text-white">
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="text-base font-bold tracking-tight text-stone-900 dark:text-stone-100">
              Coșul Meu
            </span>
          </div>

          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            <PWAInstallButton compact />
            <button
              type="button"
              onClick={() => void handleSignOut()}
              title={`Deconectare (${userDisplay})`}
              aria-label="Deconectare"
              className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-medium text-stone-600 hover:text-stone-900 hover:bg-stone-200/70 dark:text-stone-300 dark:hover:text-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Ieșire</span>
            </button>
            <ThemeToggle preference={themePreference} onChange={setThemePreference} />
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Deschide meniul"
              aria-expanded={menuOpen}
              aria-controls="side-menu-drawer"
              className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg text-stone-700 hover:text-stone-900 hover:bg-stone-200/70 dark:text-stone-200 dark:hover:text-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 dark:focus-visible:ring-teal-400"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Collapsible side menu drawer */}
      {menuOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Meniu listă"
        >
          <div
            className="fixed inset-0 bg-stone-950/55 backdrop-blur-sm transition-opacity"
            onClick={() => {
              setMenuOpen(false);
              setRenamingCategoryId(null);
            }}
            aria-hidden="true"
          />

          <aside
            id="side-menu-drawer"
            className="relative z-10 flex h-full w-[min(88vw,340px)] flex-col bg-white dark:bg-[#161d28] border-l border-stone-200/90 dark:border-stone-700/80 shadow-2xl overflow-y-auto pt-safe pb-safe"
          >
            <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-stone-200/80 dark:border-stone-800">
              <div className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-700 text-white">
                  <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="text-base font-semibold tracking-tight text-stone-900 dark:text-stone-100">
                  Meniu
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setRenamingCategoryId(null);
                }}
                aria-label="Închide meniul"
                className="min-h-[40px] min-w-[40px] -mr-1 inline-flex items-center justify-center rounded-lg text-stone-600 hover:text-stone-900 hover:bg-stone-100 dark:text-stone-300 dark:hover:text-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {/* Summary & progress */}
            <div className="p-4 border-b border-stone-200/80 dark:border-stone-800">
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                  Progres
                </h2>
                <span className="text-xs font-medium text-stone-600 dark:text-stone-300 tabular-nums whitespace-nowrap">
                  {completedCount} / {totalCount} bifate
                </span>
              </div>

              <p className="mt-1 text-xs text-stone-600 dark:text-stone-300 truncate">
                {userDisplay}
                {lastSavedAt && (
                  <>
                    <span aria-hidden="true"> · </span>
                    <span className="tabular-nums">
                      {pendingSync ? 'Se sincronizează' : `Salvat ${formatLastSaved(lastSavedAt)}`}
                    </span>
                  </>
                )}
              </p>

              <div
                className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-stone-200/80 dark:bg-stone-700/80"
                role="progressbar"
                aria-valuenow={progressPct}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Progres cumpărături"
              >
                <div
                  className="h-full rounded-full bg-teal-700 dark:bg-teal-500 transition-transform duration-200 origin-left"
                  style={{ transform: `scaleX(${progressPct / 100})` }}
                />
              </div>

              <div className="mt-2.5 flex items-center justify-between text-xs text-stone-600 dark:text-stone-300 tabular-nums">
                <span>
                  {remainingCount === 0 && totalCount > 0
                    ? 'Toate produsele sunt în coș'
                    : remainingCount === 1
                      ? '1 produs rămas'
                      : `${remainingCount} produse rămase`}
                </span>
                <span>{progressPct}%</span>
              </div>
            </div>

            {/* Categories management */}
            <div className="p-4 border-b border-stone-200/80 dark:border-stone-800">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                  Categorii
                </h2>
                <span className="text-xs font-medium text-stone-600 dark:text-stone-300 tabular-nums">
                  {categories.length}
                </span>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const val = newCategoryName;
                  if (!val.trim() || categoryBusy) return;
                  void handleCreateCategory(val).then((created) => {
                    if (created) setNewCategoryName('');
                  });
                }}
                className="mt-3 flex items-center gap-2"
              >
                <label htmlFor="new-category-input" className="sr-only">
                  Categorie nouă
                </label>
                <input
                  id="new-category-input"
                  type="text"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  maxLength={MAX_CATEGORY_LENGTH}
                  placeholder="ex. Lactate, Legume..."
                  autoComplete="off"
                  className="flex-1 min-w-0 min-h-[42px] rounded-xl border border-stone-300/90 dark:border-stone-700 bg-stone-50 dark:bg-[#0f141c] px-3 text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-500 dark:placeholder:text-stone-400 focus:outline-none focus:border-teal-700 dark:focus:border-teal-400 focus:ring-2 focus:ring-teal-700/20"
                />
                <button
                  type="submit"
                  disabled={!newCategoryName.trim() || categoryBusy}
                  aria-label="Adaugă categorie"
                  className="min-h-[42px] min-w-[42px] inline-flex items-center justify-center rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-700 dark:hover:bg-teal-600 disabled:opacity-45 text-white transition-colors cursor-pointer shrink-0"
                >
                  <Plus className="h-4.5 w-4.5" aria-hidden="true" />
                </button>
              </form>

              {categories.length > 0 ? (
                <ul className="mt-3 divide-y divide-stone-200/70 dark:divide-stone-800">
                  {categories.map((cat) => {
                    const count =
                      itemCountByCategoryKey.get(
                        normalizeRomanianText(cat.name).toLocaleLowerCase('ro-RO')
                      ) ?? 0;
                    const isRenaming = renamingCategoryId === cat.id;

                    return (
                      <li key={cat.id} className="flex items-center gap-1.5 py-1.5 min-h-[44px]">
                        {isRenaming ? (
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              void handleRenameCategory(cat, renamingCategoryValue);
                            }}
                            className="flex flex-1 min-w-0 items-center gap-1.5"
                          >
                            <input
                              type="text"
                              value={renamingCategoryValue}
                              onChange={(e) => setRenamingCategoryValue(e.target.value)}
                              maxLength={MAX_CATEGORY_LENGTH}
                              autoFocus
                              className="flex-1 min-w-0 min-h-[36px] rounded-lg border border-teal-600 bg-stone-50 dark:bg-[#0f141c] px-2.5 text-sm text-stone-900 dark:text-stone-100 focus:outline-none"
                            />
                            <button
                              type="submit"
                              disabled={!renamingCategoryValue.trim() || categoryBusy}
                              aria-label="Salvează numele categoriei"
                              className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg bg-teal-700 text-white hover:bg-teal-800 dark:hover:bg-teal-600 disabled:opacity-45 cursor-pointer shrink-0"
                            >
                              <Check className="h-4 w-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setRenamingCategoryId(null)}
                              aria-label="Anulează redenumirea"
                              className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-stone-500 hover:text-stone-900 dark:text-stone-300 dark:hover:text-stone-100 cursor-pointer shrink-0"
                            >
                              <X className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </form>
                        ) : (
                          <>
                            <div className="flex flex-1 min-w-0 items-baseline justify-between gap-2 px-1">
                              <span className="text-sm font-medium text-stone-800 dark:text-stone-100 truncate">
                                {cat.name}
                              </span>
                              <span className="text-xs font-medium text-stone-600 dark:text-stone-300 tabular-nums shrink-0">
                                {count}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setRenamingCategoryId(cat.id);
                                setRenamingCategoryValue(cat.name);
                              }}
                              aria-label={`Redenumește categoria ${cat.name}`}
                              className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-stone-500 hover:text-stone-900 hover:bg-stone-100 dark:text-stone-300 dark:hover:text-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer shrink-0"
                            >
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              disabled={categoryBusy}
                              onClick={() => void handleDeleteCategory(cat)}
                              aria-label={`Șterge categoria ${cat.name}`}
                              className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-stone-500 hover:text-rose-600 hover:bg-rose-50 dark:text-stone-300 dark:hover:text-rose-400 dark:hover:bg-rose-950/40 transition-colors cursor-pointer shrink-0"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </>
                        )}
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="mt-2.5 text-xs text-stone-600 dark:text-stone-300">
                  Nicio categorie creată încă. Poți adăuga una aici sau direct când adaugi un produs.
                </p>
              )}
            </div>

            {/* Quick actions & JSON backup */}
            <div className="p-4 space-y-2" aria-label="Acțiuni rapide și backup">
              <button
                type="button"
                onClick={() => void handleUncheckAll()}
                disabled={completedCount === 0 || batchBusy}
                className="w-full min-h-[44px] inline-flex items-center justify-start gap-2.5 rounded-xl border border-stone-300/90 dark:border-stone-700 bg-white dark:bg-[#0f141c] px-3.5 text-sm font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="h-4 w-4 shrink-0 text-stone-500 dark:text-stone-400" aria-hidden="true" />
                Debifează tot
              </button>

              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setConfirmClearOpen(true);
                }}
                disabled={completedCount === 0 || batchBusy}
                className="w-full min-h-[44px] inline-flex items-center justify-start gap-2.5 rounded-xl border border-stone-300/90 dark:border-stone-700 bg-white dark:bg-[#0f141c] px-3.5 text-sm font-medium text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/35 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
              >
                <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                Șterge produsele bifate
              </button>

              <button
                type="button"
                onClick={handleExportJSON}
                disabled={totalCount === 0 && categories.length === 0}
                className="w-full min-h-[44px] inline-flex items-center justify-start gap-2.5 rounded-xl border border-stone-300/90 dark:border-stone-700 bg-white dark:bg-[#0f141c] px-3.5 text-sm font-medium text-teal-800 dark:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950/40 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
              >
                <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                Exportă backup (JSON)
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main content */}
      <main className="flex-1 mx-auto w-full max-w-4xl px-4 sm:px-6 pt-5 pb-24 lg:py-8 lg:pb-24">
        {!isOnline && (
          <div
            role="status"
            className="mb-4 flex items-center gap-2.5 rounded-xl border border-amber-200 dark:border-amber-900/70 bg-amber-50 dark:bg-amber-950/40 px-3.5 py-2.5 text-xs sm:text-sm text-amber-800 dark:text-amber-200"
          >
            <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Mod offline — modificările se salvează local și se sincronizează automat când revine
              internetul.
            </span>
          </div>
        )}

        {/* Strict alphabetical shopping list grouped by categories */}
        <section className="space-y-3" aria-label="Lista alfabetică de cumpărături">
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="relative flex-1 min-w-0">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-500 dark:text-stone-400"
                aria-hidden="true"
              />
              <label htmlFor="list-search" className="sr-only">
                Caută în listă
              </label>
              <input
                id="list-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filtrează produsele..."
                className="w-full min-h-[44px] rounded-xl border border-stone-200/90 dark:border-stone-700/80 bg-white dark:bg-[#161d28] pl-10 pr-10 text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-500 dark:placeholder:text-stone-400 shadow-xs focus:outline-none focus:border-teal-700 dark:focus:border-teal-400 focus:ring-2 focus:ring-teal-700/20"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Șterge filtrul"
                  className="absolute right-1 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-stone-500 hover:text-stone-900 dark:text-stone-300 dark:hover:text-stone-100 cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>

            <ViewSwitcher value={viewMode} onChange={setViewMode} />
          </div>

          {loadingList || totalCount === 0 || filteredItems.length === 0 ? (
            <div className="rounded-2xl border border-stone-200/90 dark:border-stone-700/80 bg-white dark:bg-[#161d28] shadow-xs overflow-hidden">
              {loadingList ? (
                <div className="flex flex-col items-center justify-center py-16 px-4 text-stone-600 dark:text-stone-300">
                  <div className="h-6 w-6 animate-spin rounded-full border-2 border-stone-200 dark:border-stone-700 border-t-teal-700 dark:border-t-teal-400" />
                  <p className="mt-3 text-sm">Se sincronizează lista...</p>
                </div>
              ) : totalCount === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-stone-100 dark:bg-[#1e2736] text-stone-500 dark:text-stone-400">
                    <ShoppingBag className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <h2 className="mt-4 text-base font-semibold text-stone-900 dark:text-stone-100">
                    Lista este goală
                  </h2>
                  <p className="mt-1.5 max-w-xs text-sm text-stone-600 dark:text-stone-300">
                    Apasă butonul + din dreapta jos pentru a adăuga primul produs (de exemplu,
                    „Pâine – 1 buc”).
                  </p>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-12 px-6 text-center">
                  <p className="text-sm font-medium text-stone-700 dark:text-stone-200">
                    Niciun produs nu corespunde căutării „{searchQuery}”.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="mt-3 text-sm font-medium text-teal-800 dark:text-teal-300 hover:underline cursor-pointer"
                  >
                    Resetează filtrul
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div
              key={viewMode}
              className={
                viewMode === 'boxes'
                  ? 'animate-view-switch space-y-6'
                  : 'animate-view-switch rounded-2xl border border-stone-200/90 dark:border-stone-700/80 bg-white dark:bg-[#161d28] shadow-xs overflow-hidden'
              }
            >
              {activeItems.length > 0 &&
                (hasAnyActiveCategory ? (
                  <div className={viewMode === 'boxes' ? 'space-y-6' : ''}>
                    {activeCategoryGroups.map((group, groupIndex) => (
                      <div
                        key={group.key}
                        className={
                          viewMode !== 'boxes' && groupIndex > 0
                            ? 'border-t border-stone-200/90 dark:border-stone-700/80'
                            : ''
                        }
                      >
                        <div
                          className={
                            viewMode === 'boxes'
                              ? 'mb-2.5 flex items-center justify-between px-1 text-[13px] font-semibold'
                              : 'flex items-center justify-between px-4 py-2.5 bg-stone-100/85 dark:bg-[#1e2736] border-b border-stone-200/80 dark:border-stone-700/70 text-[13px] font-semibold'
                          }
                        >
                          <span
                            className={
                              group.isUncategorized
                                ? 'text-stone-600 dark:text-stone-300 font-medium'
                                : 'text-teal-800 dark:text-teal-300'
                            }
                          >
                            {group.label}
                          </span>
                          <span className="font-medium text-stone-600 dark:text-stone-300 tabular-nums">
                            {group.items.length}
                          </span>
                        </div>
                        <ul
                          className={
                            viewMode === 'boxes'
                              ? 'grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3'
                              : viewMode === 'gridline'
                                ? 'grid grid-cols-2 lg:grid-cols-3 -mr-px -mb-px overflow-hidden'
                                : 'divide-y divide-stone-200/70 dark:divide-stone-800'
                          }
                          aria-label={group.label}
                        >
                          {group.items.map((item) => (
                            <ShoppingListItemRow
                              key={item.id}
                              item={item}
                              viewMode={viewMode}
                              pendingAction={
                                pendingAction?.item.id === item.id ? pendingAction.type : null
                              }
                              actionBusy={pendingAction?.item.id === item.id && actionBusy}
                              onToggle={(it) => void handleToggleItem(it)}
                              onRequestEdit={(it) =>
                                setPendingAction({ type: 'edit', item: it })
                              }
                              onRequestDelete={(it) =>
                                setPendingAction({ type: 'delete', item: it })
                              }
                              onConfirmEdit={handleConfirmEdit}
                              onConfirmDelete={(it) => void handleConfirmDelete(it)}
                              onCancelAction={handleCancelPendingAction}
                            />
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                ) : (
                  <ul
                    className={
                      viewMode === 'boxes'
                        ? 'grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3'
                        : viewMode === 'gridline'
                          ? 'grid grid-cols-2 lg:grid-cols-3 -mr-px -mb-px overflow-hidden'
                          : 'divide-y divide-stone-200/70 dark:divide-stone-800'
                    }
                    aria-label="Produse de cumpărat"
                  >
                    {activeItems.map((item) => (
                      <ShoppingListItemRow
                        key={item.id}
                        item={item}
                        viewMode={viewMode}
                        pendingAction={
                          pendingAction?.item.id === item.id ? pendingAction.type : null
                        }
                        actionBusy={pendingAction?.item.id === item.id && actionBusy}
                        onToggle={(it) => void handleToggleItem(it)}
                        onRequestEdit={(it) =>
                          setPendingAction({ type: 'edit', item: it })
                        }
                        onRequestDelete={(it) =>
                          setPendingAction({ type: 'delete', item: it })
                        }
                        onConfirmEdit={handleConfirmEdit}
                        onConfirmDelete={(it) => void handleConfirmDelete(it)}
                        onCancelAction={handleCancelPendingAction}
                      />
                    ))}
                  </ul>
                ))}

              {completedFilteredItems.length > 0 && (
                <div
                  className={
                    activeItems.length > 0
                      ? viewMode === 'boxes'
                        ? 'pt-4 border-t border-stone-200/90 dark:border-stone-700/80'
                        : 'border-t border-stone-200/90 dark:border-stone-700/80'
                      : ''
                  }
                >
                  <div
                    className={
                      viewMode === 'boxes'
                        ? 'mb-2.5 flex items-center justify-between px-1 text-[13px] font-medium text-stone-600 dark:text-stone-300'
                        : 'flex items-center justify-between px-4 py-2.5 bg-stone-100/85 dark:bg-[#1e2736] border-b border-stone-200/80 dark:border-stone-700/70 text-[13px] font-medium text-stone-600 dark:text-stone-300'
                    }
                  >
                    <span>Cumpărate</span>
                    <span className="tabular-nums">{completedFilteredItems.length}</span>
                  </div>
                  <ul
                    className={
                      viewMode === 'boxes'
                        ? 'grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3'
                        : viewMode === 'gridline'
                          ? 'grid grid-cols-2 lg:grid-cols-3 -mr-px -mb-px overflow-hidden'
                          : 'divide-y divide-stone-200/70 dark:divide-stone-800'
                    }
                    aria-label="Produse cumpărate"
                  >
                    {completedFilteredItems.map((item) => (
                      <ShoppingListItemRow
                        key={item.id}
                        item={item}
                        viewMode={viewMode}
                        showCategory={hasAnyActiveCategory || categories.length > 0}
                        pendingAction={
                          pendingAction?.item.id === item.id ? pendingAction.type : null
                        }
                        actionBusy={pendingAction?.item.id === item.id && actionBusy}
                        onToggle={(it) => void handleToggleItem(it)}
                        onRequestEdit={(it) =>
                          setPendingAction({ type: 'edit', item: it })
                        }
                        onRequestDelete={(it) =>
                          setPendingAction({ type: 'delete', item: it })
                        }
                        onConfirmEdit={handleConfirmEdit}
                        onConfirmDelete={(it) => void handleConfirmDelete(it)}
                        onCancelAction={handleCancelPendingAction}
                      />
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {totalCount >= ITEM_QUERY_LIMIT && (
            <p className="text-xs text-stone-600 dark:text-stone-300 px-1">
              Sunt afișate primele {ITEM_QUERY_LIMIT} articole. Șterge produsele bifate pentru a
              păstra lista rapidă.
            </p>
          )}
        </section>
      </main>

      {/* Floating quick-add button (bottom-right) */}
      <button
        type="button"
        onClick={() => setAddOpen(true)}
        aria-label="Adaugă produs"
        className="fixed right-5 bottom-[max(env(safe-area-inset-bottom,0px),1.25rem)] z-30 flex h-[50px] w-[50px] items-center justify-center rounded-2xl bg-teal-700 hover:bg-teal-800 active:scale-95 dark:bg-teal-700 dark:hover:bg-teal-600 text-white shadow-lg shadow-stone-900/20 dark:shadow-black/45 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2 dark:focus-visible:ring-teal-400 dark:focus-visible:ring-offset-[#0f141c]"
      >
        <Plus className="h-[18px] w-[18px]" strokeWidth={2.5} aria-hidden="true" />
      </button>

      {/* Auto-save notification toast */}
      {toast && (
        <div
          key={toast.id}
          role="status"
          aria-live="polite"
          className="fixed left-1/2 -translate-x-1/2 bottom-24 lg:left-auto lg:translate-x-0 lg:right-24 lg:bottom-6 z-40 max-w-[calc(100vw-2rem)] pointer-events-none"
        >
          <div
            className={`flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-medium shadow-lg border ${
              toast.kind === 'error'
                ? 'bg-rose-700 text-white border-rose-600'
                : 'bg-stone-900 text-white border-stone-800 dark:bg-stone-100 dark:text-stone-900 dark:border-stone-200'
            }`}
          >
            <CheckCheck className="h-4 w-4 shrink-0 text-teal-300 dark:text-teal-700" aria-hidden="true" />
            <span className="truncate">{toast.text}</span>
          </div>
        </div>
      )}

      {/* Quick-add bottom sheet / modal */}
      <AddItemSheet
        open={addOpen}
        categories={categories}
        onCreateCategory={handleCreateCategory}
        onClose={() => setAddOpen(false)}
        onAdd={handleAddItem}
      />

      {/* Edit item modal / bottom sheet */}
      <EditItemSheet
        item={editingItem}
        categories={categories}
        onCreateCategory={handleCreateCategory}
        onClose={handleCloseEdit}
        onSave={handleSaveEdit}
      />

      {/* Confirm clear completed dialog */}
      <ConfirmClearDialog
        open={confirmClearOpen}
        count={completedCount}
        busy={batchBusy}
        onCancel={() => setConfirmClearOpen(false)}
        onConfirm={handleClearCompleted}
      />
    </div>
  );
}
