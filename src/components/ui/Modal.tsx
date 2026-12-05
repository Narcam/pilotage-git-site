import * as Dialog from '@radix-ui/react-dialog';
import type { ReactNode } from 'react';
import { useUi } from '../../hooks/useUi';
import { Icon } from './Icon';

type Variant = 'modal' | 'drawer' | 'palette';

interface ModalProps {
  title: string;
  description: string;
  variant?: Variant;
  /** Palette : pas d'en-tête visible, le titre reste exposé aux lecteurs d'écran. */
  hideHeader?: boolean;
  children: ReactNode;
}

/**
 * Dialogue Radix (WAI-ARIA) piloté par l'état global : Échap, clic backdrop, piège de focus
 * et retour du focus sur l'élément déclencheur.
 */
export function Modal({ title, description, variant = 'modal', hideHeader = false, children }: ModalProps) {
  const { close, returnFocusRef } = useUi();

  return (
    <Dialog.Root open onOpenChange={(next) => !next && close()}>
      <Dialog.Portal>
        <Dialog.Overlay className="overlay" />
        <Dialog.Content
          className={`dialog dialog--${variant}`}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            // Ne reprend pas le focus si un autre dialogue vient de s'ouvrir (ex. palette → tiroir).
            if (!document.querySelector('[role="dialog"]')) returnFocusRef.current?.focus();
          }}
        >
          <div className={hideHeader ? 'sr-only' : 'dialog-head'}>
            <Dialog.Title className="dialog-title">{title}</Dialog.Title>
            {!hideHeader && (
              <Dialog.Close className="btn btn-sm icon-btn" aria-label="Fermer">
                <Icon name="close" size={16} />
              </Dialog.Close>
            )}
          </div>
          <Dialog.Description className="sr-only">{description}</Dialog.Description>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
