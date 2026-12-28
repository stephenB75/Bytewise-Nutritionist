import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

type Snack = { id: number; message: string; tone: 'info' | 'error'; action?: { label: string; run: () => void } };
type ShowSnack = (message: string, options?: { tone?: Snack['tone']; action?: Snack['action'] }) => void;

const SnackContext = createContext<ShowSnack>(() => {});
export const useSnack = () => useContext(SnackContext);

/**
 * Short in-app confirmations, with an optional action such as Undo. `toast` isn't used for these
 * because the native app turns toasts into phone notifications.
 */
export function SnackProvider({ children }: { children: ReactNode }) {
  const [snack, setSnack] = useState<Snack | null>(null);
  const nextId = useRef(0);
  const show = useCallback<ShowSnack>((message, options = {}) => {
    nextId.current += 1;
    setSnack({ id: nextId.current, message, tone: options.tone ?? 'info', action: options.action });
  }, []);

  useEffect(() => {
    if (!snack) return;
    const timer = window.setTimeout(() => setSnack(null), snack.action ? 6000 : 4000);
    return () => window.clearTimeout(timer);
  }, [snack]);

  return (
    <SnackContext.Provider value={show}>
      {children}
      {/* Above dialogs, and pointer-events-auto because Radix turns pointer events off outside an open dialog. */}
      <div
        className="pointer-events-none fixed inset-x-0 z-[120] flex justify-center px-4"
        style={{ bottom: 'calc(var(--nav-height) + 1.25rem)' }}
        role="status"
        aria-live="polite"
      >
        {snack && (
          <div
            key={snack.id}
            data-snack
            className={`pointer-events-auto flex max-w-md items-center gap-4 rounded-xl px-4 py-3 text-[15px] text-white shadow-lg animate-in fade-in slide-in-from-bottom-2 ${
              snack.tone === 'error' ? 'bg-danger' : 'bg-ink'
            }`}
          >
            <span>{snack.message}</span>
            {snack.action && (
              <button
                type="button"
                className="-my-2 shrink-0 py-2 font-semibold text-brand"
                onClick={() => {
                  snack.action?.run();
                  setSnack(null);
                }}
              >
                {snack.action.label}
              </button>
            )}
          </div>
        )}
      </div>
    </SnackContext.Provider>
  );
}
