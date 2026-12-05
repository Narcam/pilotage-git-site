import { useEffect, useRef, useState } from 'react';
import { copyToClipboard } from '../../lib/clipboard';
import { Icon } from './Icon';

interface CopyButtonProps {
  value: string;
  label?: string;
  ariaLabel?: string;
  className?: string;
}

/** Bouton de copie réutilisable avec retour visuel et annonce d'état accessible. */
export function CopyButton({ value, label = 'Copier', ariaLabel, className = 'btn btn-sm' }: CopyButtonProps) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const handleCopy = async () => {
    const ok = await copyToClipboard(value);
    setCopied(ok);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <>
      <button type="button" className={className} onClick={handleCopy} aria-label={ariaLabel}>
        <Icon name={copied ? 'check' : 'copy'} size={14} />
        {copied ? 'Copié' : label}
      </button>
      <span className="sr-only" role="status">
        {copied ? `${label} copié dans le presse-papiers` : ''}
      </span>
    </>
  );
}
