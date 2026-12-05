import { useUi } from '../../hooks/useUi';
import { buildDiagnosticCommands } from '../../lib/commands';
import type { AutosyncAlert } from '../../lib/schemas';
import { CommandBlock } from '../ui/CommandBlock';

interface AutosyncBannerProps {
  alert: AutosyncAlert;
  recentLines?: readonly string[];
  localPath?: string;
}

/** Bandeau rouge prioritaire : alerte autosync.bat avec log récent repliable et commandes de diagnostic. */
export function AutosyncBanner({ alert, recentLines = [], localPath }: AutosyncBannerProps) {
  const ui = useUi();
  const detail =
    alert.level === 'CONFLIT'
      ? `Relevé ${alert.timestamp} · pull --rebase annulé automatiquement (git rebase --abort).`
      : `Relevé ${alert.timestamp} · ${alert.message}`;
  const diagnostics = localPath ? buildDiagnosticCommands(localPath) : [];

  return (
    <div className="banner banner--alert flex-col items-stretch" role="alert">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="banner-title">
            {alert.level} autosync.bat — {alert.repo}
          </p>
          <p className="banner-sub">{detail}</p>
        </div>
        <button
          type="button"
          className="btn btn-danger-outline w-full px-5 py-3 md:w-auto md:py-0"
          onClick={() => ui.open({ type: 'inspect', repoName: alert.repo })}
        >
          Inspecter
        </button>
      </div>

      {(recentLines.length > 0 || diagnostics.length > 0) && (
        <details className="autosync-details">
          <summary className="autosync-summary">Détails log autosync.bat &amp; commandes de diagnostic</summary>
          <div className="mt-2 flex flex-col gap-3">
            {recentLines.length > 0 && (
              <pre className="code-block">{recentLines.slice(-5).join('\n')}</pre>
            )}
            {diagnostics.map((cmd, idx) => (
              <CommandBlock key={cmd} command={cmd} label={`commande diagnostic ${idx + 1}`} />
            ))}
          </div>
        </details>
      )}
    </div>
  );
}
