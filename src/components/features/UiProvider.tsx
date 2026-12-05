import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react';
import { UiContext, type UiContextValue } from '../../hooks/uiContext';
import type { ActiveDialog } from '../../types';

/** État global des dialogues (palette, tiroir, modales) : un seul actif à la fois, focus restitué. */
export function UiProvider({ children }: { children: ReactNode }) {
  const [active, setActive] = useState<ActiveDialog | null>(null);
  const activeRef = useRef<ActiveDialog | null>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);

  const open = useCallback((dialog: ActiveDialog) => {
    if (!activeRef.current) {
      returnFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    }
    activeRef.current = dialog;
    setActive(dialog);
  }, []);

  const close = useCallback(() => {
    activeRef.current = null;
    setActive(null);
  }, []);

  const value = useMemo<UiContextValue>(
    () => ({ active, open, close, returnFocusRef }),
    [active, open, close],
  );
  return <UiContext.Provider value={value}>{children}</UiContext.Provider>;
}
