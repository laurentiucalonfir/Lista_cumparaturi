import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import { Check, Pencil, Trash2, X } from 'lucide-react';
import type { ShoppingItem, ViewMode } from '../lib/types';

export type ItemActionType = 'edit' | 'delete';

interface ShoppingListItemRowProps {
  item: ShoppingItem;
  showCategory?: boolean;
  viewMode?: ViewMode;
  pendingAction?: ItemActionType | null;
  actionBusy?: boolean;
  onToggle: (item: ShoppingItem) => void;
  onRequestEdit: (item: ShoppingItem) => void;
  onRequestDelete: (item: ShoppingItem) => void;
  onConfirmEdit?: (item: ShoppingItem) => void;
  onConfirmDelete?: (item: ShoppingItem) => void;
  onCancelAction?: () => void;
}

const AXIS_LOCK_PX = 10;
const CONFIRM_CLICK_DEDUPE_MS = 650;
const CONFIRM_HIT_SLOP_PX = 10;

interface ConfirmActionButtonProps {
  disabled: boolean;
  ariaLabel?: string;
  className: string;
  onAction: () => void;
  children: ReactNode;
}

function ConfirmActionButton({
  disabled,
  ariaLabel,
  className,
  onAction,
  children,
}: ConfirmActionButtonProps) {
  const activePointerIdRef = useRef<number | null>(null);
  const lastPointerFiredAtRef = useRef(0);

  const handlePointerDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (disabled) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    activePointerIdRef.current = e.pointerId;
  };

  const handlePointerUp = (e: ReactPointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (disabled) {
      activePointerIdRef.current = null;
      return;
    }
    if (activePointerIdRef.current !== e.pointerId) return;
    activePointerIdRef.current = null;

    const rect = e.currentTarget.getBoundingClientRect();
    const inside =
      e.clientX >= rect.left - CONFIRM_HIT_SLOP_PX &&
      e.clientX <= rect.right + CONFIRM_HIT_SLOP_PX &&
      e.clientY >= rect.top - CONFIRM_HIT_SLOP_PX &&
      e.clientY <= rect.bottom + CONFIRM_HIT_SLOP_PX;

    if (inside) {
      lastPointerFiredAtRef.current = Date.now();
      onAction();
    }
  };

  const handlePointerCancel = (e: ReactPointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    activePointerIdRef.current = null;
  };

  const handleClick = (e: ReactMouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (disabled) return;
    // Keyboard activation (Enter/Space) always uses detail === 0
    if (e.detail !== 0 && Date.now() - lastPointerFiredAtRef.current < CONFIRM_CLICK_DEDUPE_MS) {
      return;
    }
    onAction();
  };

  return (
    <button
      type="button"
      disabled={disabled}
      aria-label={ariaLabel}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
      onClick={handleClick}
      className={className}
    >
      {children}
    </button>
  );
}

export function ShoppingListItemRow({
  item,
  showCategory = false,
  viewMode = 'list',
  pendingAction = null,
  actionBusy = false,
  onToggle,
  onRequestEdit,
  onRequestDelete,
  onConfirmEdit,
  onConfirmDelete,
  onCancelAction,
}: ShoppingListItemRowProps) {
  const isCompact = viewMode !== 'list';
  const threshold = isCompact ? 54 : 72;
  const maxDrag = isCompact ? 84 : 108;

  const [dragX, setDragX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const rowButtonRef = useRef<HTMLButtonElement | null>(null);
  const activeRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    axis: 'none' | 'swipe' | 'scroll';
    dragX: number;
  } | null>(null);
  const didSwipeRef = useRef(false);
  const cleanupRef = useRef<(() => void) | null>(null);

  const callbacksRef = useRef({
    item,
    threshold,
    maxDrag,
    pendingAction,
    onRequestEdit,
    onRequestDelete,
  });
  callbacksRef.current = {
    item,
    threshold,
    maxDrag,
    pendingAction,
    onRequestEdit,
    onRequestDelete,
  };

  const endGesture = useCallback(() => {
    cleanupRef.current?.();
    cleanupRef.current = null;
    activeRef.current = null;
    setIsDragging(false);
    setDragX(0);
  }, []);

  useEffect(() => {
    return () => {
      cleanupRef.current?.();
      cleanupRef.current = null;
    };
  }, []);

  // Cancel native horizontal panning on touch devices (iOS Safari / Android Chrome)
  // so the browser never enters a post-swipe pan/overscroll click-suppression window.
  useEffect(() => {
    const el = rowButtonRef.current;
    if (!el) return;

    let startX = 0;
    let startY = 0;
    let axis: 'none' | 'swipe' | 'scroll' = 'none';

    const onTouchStart = (e: TouchEvent) => {
      if (callbacksRef.current.pendingAction || e.touches.length !== 1) {
        axis = 'scroll';
        return;
      }
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
      axis = 'none';
    };

    const onTouchMove = (e: TouchEvent) => {
      if (axis === 'scroll' || e.touches.length !== 1) return;
      const dx = e.touches[0].clientX - startX;
      const dy = e.touches[0].clientY - startY;

      if (axis === 'none') {
        if (Math.abs(dy) > AXIS_LOCK_PX && Math.abs(dy) > Math.abs(dx)) {
          axis = 'scroll';
          return;
        }
        if (Math.abs(dx) > AXIS_LOCK_PX && Math.abs(dx) > Math.abs(dy)) {
          axis = 'swipe';
        }
      }

      if (axis === 'swipe' && e.cancelable) {
        e.preventDefault();
      }
    };

    const onTouchEnd = () => {
      axis = 'none';
    };

    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchmove', onTouchMove, { passive: false });
    el.addEventListener('touchend', onTouchEnd, { passive: true });
    el.addEventListener('touchcancel', onTouchEnd, { passive: true });

    return () => {
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', onTouchEnd);
      el.removeEventListener('touchcancel', onTouchEnd);
    };
  }, []);

  const handlePointerDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (pendingAction) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    cleanupRef.current?.();
    didSwipeRef.current = false;

    activeRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      axis: 'none',
      dragX: 0,
    };

    const handleWindowMove = (ev: PointerEvent) => {
      const state = activeRef.current;
      if (!state || state.pointerId !== ev.pointerId) return;

      const dx = ev.clientX - state.startX;
      const dy = ev.clientY - state.startY;

      if (state.axis === 'none') {
        if (Math.abs(dy) > AXIS_LOCK_PX && Math.abs(dy) > Math.abs(dx)) {
          state.axis = 'scroll';
          return;
        }
        if (Math.abs(dx) > AXIS_LOCK_PX && Math.abs(dx) > Math.abs(dy)) {
          state.axis = 'swipe';
          didSwipeRef.current = true;
          setIsDragging(true);
        } else {
          return;
        }
      }

      if (state.axis !== 'swipe') return;

      const { maxDrag: currentMaxDrag } = callbacksRef.current;
      const sign = dx < 0 ? -1 : 1;
      const abs = Math.abs(dx);
      const damped =
        abs <= currentMaxDrag
          ? abs
          : currentMaxDrag + (abs - currentMaxDrag) * 0.22;
      const nextX = sign * Math.min(damped, currentMaxDrag + 16);

      state.dragX = nextX;
      setDragX(nextX);
    };

    const handleWindowEnd = (ev: PointerEvent) => {
      const state = activeRef.current;
      if (!state || state.pointerId !== ev.pointerId) return;

      const wasSwipe = state.axis === 'swipe';
      const finalX = state.dragX;
      const {
        item: currentItem,
        threshold: currentThreshold,
        onRequestEdit: requestEdit,
        onRequestDelete: requestDelete,
      } = callbacksRef.current;

      endGesture();

      if (!wasSwipe) return;

      if (finalX <= -currentThreshold) {
        requestEdit(currentItem);
      } else if (finalX >= currentThreshold) {
        requestDelete(currentItem);
      }
    };

    window.addEventListener('pointermove', handleWindowMove, { passive: true });
    window.addEventListener('pointerup', handleWindowEnd, { passive: true });
    window.addEventListener('pointercancel', handleWindowEnd, { passive: true });

    cleanupRef.current = () => {
      window.removeEventListener('pointermove', handleWindowMove);
      window.removeEventListener('pointerup', handleWindowEnd);
      window.removeEventListener('pointercancel', handleWindowEnd);
    };
  };

  const handleClick = () => {
    if (didSwipeRef.current) {
      didSwipeRef.current = false;
      return;
    }
    if (pendingAction) return;
    onToggle(item);
  };

  const handleKeyDown = (e: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (pendingAction) return;
    if (e.key === 'e' || e.key === 'E') {
      e.preventDefault();
      onRequestEdit(item);
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      onRequestDelete(item);
    }
  };

  const containerClass =
    viewMode === 'boxes'
      ? `group relative overflow-hidden overscroll-x-contain touch-pan-y rounded-2xl border shadow-xs transition-colors min-w-0 ${
          pendingAction === 'delete'
            ? 'border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-[#2e161b]'
            : pendingAction === 'edit'
              ? 'border-teal-300 dark:border-teal-700 bg-teal-50 dark:bg-[#192944]'
              : 'border-stone-200/90 dark:border-stone-700/80 bg-white dark:bg-[#191f2e] hover:border-teal-700/50 dark:hover:border-teal-400/50'
        }`
      : viewMode === 'gridline'
        ? `group relative overflow-hidden overscroll-x-contain touch-pan-y border-r border-b border-stone-200/90 dark:border-stone-700/75 min-w-0 transition-colors ${
            pendingAction === 'delete'
              ? 'bg-rose-50 dark:bg-[#2e161b]'
              : pendingAction === 'edit'
                ? 'bg-teal-50 dark:bg-[#192944]'
                : 'bg-white dark:bg-[#191f2e]'
          }`
        : `group relative overflow-hidden overscroll-x-contain touch-pan-y transition-colors ${
            pendingAction === 'delete'
              ? 'bg-rose-50 dark:bg-[#2e161b]'
              : pendingAction === 'edit'
                ? 'bg-teal-50 dark:bg-[#192944]'
                : 'bg-white dark:bg-[#191f2e]'
          }`;

  const swipingRight = dragX > 0;
  const swipingLeft = dragX < 0;
  const deleteReady = dragX >= threshold;
  const editReady = dragX <= -threshold;

  const toggleAriaLabel = item.completed
    ? `Debifează ${item.name}. Glisează stânga pentru editare sau dreapta pentru ștergere.`
    : `Bifează ${item.name}. Glisează stânga pentru editare sau dreapta pentru ștergere.`;

  const checkboxVisual = (
    <span
      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
        item.completed
          ? 'border-teal-700 bg-teal-700 text-white dark:border-teal-500 dark:bg-teal-600'
          : 'border-stone-300 dark:border-stone-500 bg-white dark:bg-[#111520] group-hover:border-teal-700 dark:group-hover:border-teal-400'
      }`}
      aria-hidden="true"
    >
      {item.completed && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
    </span>
  );

  const categoryLabel =
    showCategory && item.category ? (
      <span
        className={`text-xs ${
          item.completed
            ? 'line-through text-stone-500 dark:text-stone-400'
            : 'text-stone-600 dark:text-stone-300'
        }`}
      >
        {item.category}
      </span>
    ) : null;

  const swipeUnderlay =
    dragX !== 0 && !pendingAction ? (
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 flex items-center px-3.5 sm:px-4 text-white transition-colors duration-100 ${
          swipingRight
            ? deleteReady
              ? 'justify-start bg-rose-600 dark:bg-rose-600'
              : 'justify-start bg-rose-500/90 dark:bg-rose-700/90'
            : editReady
              ? 'justify-end bg-teal-700 dark:bg-teal-700'
              : 'justify-end bg-teal-600/90 dark:bg-teal-800/90'
        }`}
      >
        {swipingRight && (
          <span
            className={`inline-flex items-center gap-1.5 text-xs font-semibold transition-transform duration-150 ${
              deleteReady ? 'scale-105' : 'scale-95 opacity-90'
            }`}
          >
            <Trash2 className="h-4 w-4 shrink-0" />
            {!isCompact && <span>Șterge</span>}
          </span>
        )}
        {swipingLeft && (
          <span
            className={`inline-flex items-center gap-1.5 text-xs font-semibold transition-transform duration-150 ${
              editReady ? 'scale-105' : 'scale-95 opacity-90'
            }`}
          >
            {!isCompact && <span>Editează</span>}
            <Pencil className="h-4 w-4 shrink-0" />
          </span>
        )}
      </div>
    ) : null;

  const buttonLayoutClass =
    viewMode === 'list'
      ? 'relative z-10 flex w-full min-h-[54px] items-center gap-3 px-3.5 sm:px-4 py-2.5 text-left cursor-pointer bg-white dark:bg-[#191f2e] hover:bg-stone-50 dark:hover:bg-[#232b3e] touch-pan-y select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-teal-700 dark:focus-visible:ring-teal-400'
      : viewMode === 'boxes'
        ? 'relative z-10 flex h-full w-full min-h-[68px] flex-col items-start justify-center gap-1 px-3 py-3 text-left cursor-pointer bg-white dark:bg-[#191f2e] hover:bg-stone-50 dark:hover:bg-[#232b3e] touch-pan-y select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-teal-700 dark:focus-visible:ring-teal-400'
        : 'relative z-10 flex h-full w-full min-h-[66px] flex-col items-start justify-center gap-1 px-2.5 sm:px-3 py-2.5 text-left cursor-pointer bg-white dark:bg-[#191f2e] hover:bg-stone-50 dark:hover:bg-[#232b3e] touch-pan-y select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-teal-700 dark:focus-visible:ring-teal-400';

  const transitionClass =
    isDragging || pendingAction
      ? ''
      : 'transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]';

  const isDelete = pendingAction === 'delete';
  const promptText = isDelete ? `Ștergi „${item.name}”?` : `Editezi „${item.name}”?`;

  const confirmOverlay = pendingAction ? (
    <div
      key={pendingAction}
      role="alertdialog"
      aria-label={
        isDelete
          ? `Confirmă ștergerea produsului ${item.name}`
          : `Confirmă editarea produsului ${item.name}`
      }
      onPointerDown={(e) => e.stopPropagation()}
      onPointerUp={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      className={`absolute inset-0 z-20 flex touch-manipulation ${
        isCompact
          ? 'flex-col justify-center gap-1.5 px-2.5 sm:px-3 py-1.5'
          : 'items-center justify-between gap-2 px-3.5 sm:px-4 py-1.5'
      } ${
        isDelete
          ? 'bg-rose-50 dark:bg-[#2e161b]'
          : 'bg-teal-50 dark:bg-[#192944]'
      }`}
    >
      <p
        className={`flex min-w-0 items-center font-medium ${
          isCompact ? 'gap-1.5 text-xs font-semibold leading-tight' : 'flex-1 gap-2 text-sm leading-tight'
        } ${
          isDelete
            ? 'text-rose-800 dark:text-rose-300'
            : 'text-teal-900 dark:text-teal-200'
        }`}
      >
        {isDelete ? (
          <Trash2
            className={isCompact ? 'h-3.5 w-3.5 shrink-0' : 'h-4 w-4 shrink-0'}
            aria-hidden="true"
          />
        ) : (
          <Pencil
            className={isCompact ? 'h-3.5 w-3.5 shrink-0' : 'h-4 w-4 shrink-0'}
            aria-hidden="true"
          />
        )}
        <span className="truncate">{promptText}</span>
      </p>

      <div className="flex items-center gap-1.5 shrink-0">
        <ConfirmActionButton
          disabled={actionBusy}
          ariaLabel="Anulează"
          onAction={() => onCancelAction?.()}
          className={`${
            isCompact
              ? 'min-h-[36px] min-w-[36px] sm:px-2.5'
              : 'min-h-[40px] px-3.5'
          } inline-flex items-center justify-center rounded-lg border border-stone-300 dark:border-stone-600 bg-white dark:bg-[#111520] text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800 transition-colors cursor-pointer touch-manipulation select-none whitespace-nowrap disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 dark:focus-visible:ring-teal-400`}
        >
          {isCompact ? (
            <>
              <X className="h-3.5 w-3.5 sm:hidden" aria-hidden="true" />
              <span className="hidden sm:inline">Anulează</span>
            </>
          ) : (
            'Anulează'
          )}
        </ConfirmActionButton>
        <ConfirmActionButton
          disabled={actionBusy}
          onAction={() => {
            if (isDelete) {
              onConfirmDelete?.(item);
            } else {
              onConfirmEdit?.(item);
            }
          }}
          className={`${
            isCompact ? 'flex-1 min-h-[36px] px-2' : 'min-h-[40px] px-3.5'
          } inline-flex items-center justify-center rounded-lg text-xs font-semibold text-white transition-colors cursor-pointer touch-manipulation select-none whitespace-nowrap disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 ${
            isDelete
              ? 'bg-rose-600 hover:bg-rose-700 dark:bg-rose-600 dark:hover:bg-rose-500 focus-visible:ring-rose-500'
              : 'bg-teal-700 hover:bg-teal-800 dark:bg-teal-700 dark:hover:bg-teal-600 focus-visible:ring-teal-700 dark:focus-visible:ring-teal-400'
          }`}
        >
          {actionBusy ? '...' : isDelete ? 'Șterge' : 'Editează'}
        </ConfirmActionButton>
      </div>
    </div>
  ) : null;

  return (
    <li className={containerClass}>
      {swipeUnderlay}

      <button
        ref={rowButtonRef}
        type="button"
        draggable={false}
        disabled={Boolean(pendingAction)}
        aria-hidden={Boolean(pendingAction)}
        tabIndex={pendingAction ? -1 : 0}
        onDragStart={(e) => e.preventDefault()}
        onPointerDown={handlePointerDown}
        onClick={handleClick}
        onKeyDown={handleKeyDown}
        aria-pressed={item.completed}
        aria-label={toggleAriaLabel}
        style={
          dragX !== 0 && !pendingAction
            ? { transform: `translate3d(${dragX}px, 0, 0)` }
            : undefined
        }
        className={`${buttonLayoutClass} ${transitionClass} ${
          pendingAction ? 'pointer-events-none invisible' : ''
        }`}
      >
        {viewMode === 'list' ? (
          <>
            {checkboxVisual}
            <span
              className={`flex flex-1 min-w-0 items-baseline justify-between gap-3 transition-opacity duration-150 ${
                item.completed ? 'opacity-60' : 'opacity-100'
              }`}
            >
              <span
                className={`text-[17px] leading-snug break-words min-w-0 ${
                  item.completed
                    ? 'line-through text-stone-500 dark:text-stone-400 font-normal'
                    : 'text-stone-900 dark:text-stone-100 font-medium'
                }`}
              >
                {item.name}
              </span>
              {categoryLabel && <span className="shrink-0 text-right">{categoryLabel}</span>}
            </span>
          </>
        ) : (
          <div
            className={`flex w-full min-w-0 items-start gap-2.5 transition-opacity duration-150 ${
              item.completed ? 'opacity-60' : 'opacity-100'
            }`}
          >
            <span className="mt-0.5">{checkboxVisual}</span>
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span
                className={`text-[17px] leading-snug break-words min-w-0 ${
                  item.completed
                    ? 'line-through text-stone-500 dark:text-stone-400 font-normal'
                    : 'text-stone-900 dark:text-stone-100 font-medium'
                }`}
              >
                {item.name}
              </span>
              {categoryLabel && <span className="truncate">{categoryLabel}</span>}
            </span>
          </div>
        )}
      </button>

      {confirmOverlay}
    </li>
  );
}
