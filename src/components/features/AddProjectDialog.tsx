import { useUi } from '../../hooks/useUi';
import { Modal } from '../ui/Modal';
import { AddProjectForm } from './AddProjectForm';

export function AddProjectDialog() {
  const { active } = useUi();
  if (active?.type !== 'add-project') return null;
  return (
    <Modal title="Ajouter un projet" description="Déclarer un dépôt à suivre dans le portefeuille Pilotage Git.">
      <AddProjectForm />
    </Modal>
  );
}
