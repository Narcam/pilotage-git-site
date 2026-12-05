import { useUi } from '../../hooks/useUi';
import type { AutosyncAlert } from '../../lib/schemas';

/** Bandeau rouge prioritaire : alerte autosync.bat (conflit de rebase ou erreur) sur un dépôt. */
export function AutosyncBanner({ alert }: { alert: AutosyncAlert }) {
  const ui = useUi();
  const detail =
    alert.level === 'CONFLIT'
      ? `Relevé ${alert.timestamp} · pull --rebase annulé automatiquement (git rebase --abort).`
      : `Relevé ${alert.timestamp} · ${alert.message}`;

  return (
    <div className="banner banner--alert flex-col md:flex-row md:items-center" role="alert">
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
  );
}
