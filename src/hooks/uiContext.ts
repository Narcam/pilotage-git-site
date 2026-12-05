import { createContext } from 'react';
import type { ActiveDialog } from '../types';

export interface UiContextValue {
  active: ActiveDialog | null;
  open: (dialog: ActiveDialog) => void;
  close: () => void;
  /** Élément à refocaliser à la fermeture du dernier dialogue ouvert depuis la page. */
  returnFocusRef: { current: HTMLElement | null };
}

export const UiContext = createContext<UiContextValue | null>(null);
