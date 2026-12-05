import type { ReactNode } from 'react';

/** En-tête de vue : <h1> unique et visible quel que soit l'état asynchrone. */
export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="toolbar-row">
      <div className="min-w-0">
        <h1 className="page-title">{title}</h1>
        {subtitle && <p className="banner-sub">{subtitle}</p>}
      </div>
      {actions}
    </div>
  );
}
