import { useWorkspace } from '../../hooks/useWorkspace';
import { copyToClipboard } from '../../lib/clipboard';

/**
 * Bandeau de conflit de version (BroadcastChannel ou preflight 409/412) : le brouillon local
 * n'est jamais perdu (« Copier mon brouillon » / « Recharger la version Drive »).
 */
export function ConflictBanner() {
  const { conflict, reloadFromDrive, getDraftSnapshot } = useWorkspace();
  if (!conflict) return null;

  const detail =
    conflict.kind === 'preflight'
      ? `409 Conflict — contrôle preflight : ${conflict.fileName} a changé sur Drive (headRevisionId / md5Checksum). Rien n'a été écrasé.`
      : `${conflict.fileName} a été modifié dans un autre onglet. Votre brouillon local est conservé.`;

  return (
    <div className="banner banner--warn flex-col md:flex-row md:items-center" role="alert">
      <div>
        <p className="banner-title">Conflit de version — une version plus récente existe sur Drive</p>
        <p className="banner-sub">{detail}</p>
      </div>
      <div className="flex flex-col gap-2 md:flex-row">
        <button
          type="button"
          className="btn"
          onClick={() => void copyToClipboard(getDraftSnapshot() ?? '')}
        >
          Copier mon brouillon
        </button>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => void reloadFromDrive()}
        >
          Recharger la version Drive
        </button>
      </div>
    </div>
  );
}
