import { useId, useState } from 'react';
import {
  buildBranchPromotionCommand,
  buildBranchRecetteCommand,
  buildBranchRollbackCommand,
} from '../../lib/commands';
import type { Project } from '../../lib/schemas';
import { CommandBlock } from '../ui/CommandBlock';
import { Tabs } from '../ui/Tabs';

interface BranchCommandsProps {
  project: Project;
  branch: string;
  headShortHash: string | null;
}

const TABS = [
  { id: 'recette', label: 'Recette' },
  { id: 'promotion', label: 'Promotion' },
  { id: 'rollback', label: 'Rollback' },
];

/** Onglets de commandes PowerShell copiables (Recette, Promotion, Rollback) pour le tiroir de branche. */
export function BranchCommands({ project, branch, headShortHash }: BranchCommandsProps) {
  const [tab, setTab] = useState('recette');
  const prefix = useId();
  const promotion = buildBranchPromotionCommand(project, branch);
  const rollback = buildBranchRollbackCommand(project, branch, headShortHash);

  return (
    <div className="flex flex-col gap-3">
      <Tabs label="Commandes de la branche" tabs={TABS} activeId={tab} onChange={setTab} idPrefix={prefix} />
      <div role="tabpanel" id={`${prefix}-panel-${tab}`} aria-labelledby={`${prefix}-tab-${tab}`}>
        {tab === 'recette' && (
          <CommandBlock command={buildBranchRecetteCommand(project, branch)} label="commande de recette locale" />
        )}
        {tab === 'promotion' &&
          (promotion ? (
            <CommandBlock command={promotion} label="commande de promotion" />
          ) : (
            <p className="banner-sub">Aucune promotion : cette branche est la production.</p>
          ))}
        {tab === 'rollback' &&
          (rollback ? (
            <CommandBlock command={rollback} label="commande de rollback" />
          ) : (
            <p className="banner-sub">Aucun commit connu à annuler sur cette branche.</p>
          ))}
      </div>
    </div>
  );
}
