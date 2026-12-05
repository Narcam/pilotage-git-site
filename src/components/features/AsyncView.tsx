import type { ReactNode } from 'react';
import { useUi } from '../../hooks/useUi';
import { useWorkspace } from '../../hooks/useWorkspace';
import type { WorkspaceData } from '../../types';
import { EmptyState, ErrorState, Skeleton } from '../ui/StateViews';

/** Rend les 4 états asynchrones explicites (Chargement, Succès, Vide, Erreur) + connexion Drive requise. */
export function AsyncView({ children }: { children: (data: WorkspaceData) => ReactNode }) {
  const workspace = useWorkspace();
  const ui = useUi();

  switch (workspace.status) {
    case 'loading':
      return <Skeleton />;
    case 'error':
      return <ErrorState message={workspace.errorMessage ?? 'Erreur inattendue.'} onRetry={workspace.retry} />;
    case 'signed_out':
      return (
        <EmptyState
          title="Connexion Google Drive requise"
          text={workspace.errorMessage ?? 'Connectez Google Drive pour afficher vos projets.'}
          actionLabel="Configurer Google Drive"
          onAction={() => ui.open({ type: 'settings' })}
        />
      );
    case 'empty':
      return (
        <EmptyState
          title="Aucun dépôt suivi pour l'instant"
          text="Ajoutez votre premier projet pour alimenter le portefeuille."
          actionLabel="+ Projet"
          onAction={() => ui.open({ type: 'add-project' })}
        />
      );
    default:
      return workspace.data ? children(workspace.data) : null;
  }
}
