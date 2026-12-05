import { useEffect, useRef, useState } from 'react';
import { copyToClipboard } from '../../lib/clipboard';
import { Icon } from './Icon';

/** Bloc de commande en lecture seule avec bouton « Copier » (aucune exécution Git côté application). */
export function CommandBlock({ command, label }: { command: string; label: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const handleCopy = async () => {
    const ok = await copyToClipboard(command);
    setCopied(ok);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex flex-col gap-2">
      <pre className="code-block">
        <code>{command}</code>
      </pre>
      <div className="flex items-center gap-2">
        <button type="button" className="btn btn-sm" onClick={handleCopy} aria-label={`Copier : ${label}`}>
          <Icon name={copied ? 'check' : 'copy'} size={14} />
          {copied ? 'Copié' : 'Copier'}
        </button>
        <span className="sr-only" role="status">
          {copied ? 'Commande copiée dans le presse-papiers' : ''}
        </span>
      </div>
    </div>
  );
}
