import { useUi } from '../../hooks/useUi';
import { Modal } from '../ui/Modal';
import { GateForm } from './GateForm';

/** Modale Radix « Consigner un passage » (persiste dans gates.json via couches 1 + 2). */
export function GateFormDialog() {
  const { active } = useUi();
  if (active?.type !== 'add-gate') return null;

  return (
    <Modal title="Consigner un passage" description="Enregistrer un passage de validation ou de mise en production dans gates.json.">
      <GateForm initialProjectId={active.projectId} defaultFrom={active.defaultFromBranch ?? 'dev'} />
    </Modal>
  );
}
