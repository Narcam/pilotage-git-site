import { useState } from 'react';

interface ExpandableTextProps {
  text: string;
  className?: string;
}

/** Texte tronqué en 1 ligne avec info-bulle au survol et dépliage intégral au clic / clavier. */
export function ExpandableText({ text, className = '' }: ExpandableTextProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <button
      type="button"
      className={`expandable-text ${expanded ? 'expandable-text--expanded' : ''} ${className}`.trim()}
      title={text}
      aria-expanded={expanded}
      onClick={() => setExpanded((prev) => !prev)}
    >
      {text}
    </button>
  );
}
