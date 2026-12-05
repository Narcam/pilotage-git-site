import { CopyButton } from './CopyButton';

/** Bloc de commande en lecture seule avec bouton « Copier » (aucune exécution Git côté application). */
export function CommandBlock({ command, label }: { command: string; label: string }) {
  return (
    <div className="flex flex-col gap-2">
      <pre className="code-block">
        <code>{command}</code>
      </pre>
      <div className="flex items-center gap-2">
        <CopyButton value={command} label="Copier" ariaLabel={`Copier : ${label}`} />
      </div>
    </div>
  );
}
