import { Command } from 'cmdk';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUi } from '../../hooks/useUi';
import { useWorkspace } from '../../hooks/useWorkspace';
import { paletteFilter } from '../../lib/search';
import { Icon } from '../ui/Icon';
import { Modal } from '../ui/Modal';

function PaletteBody() {
  const { open, close } = useUi();
  const { data } = useWorkspace();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const projects = (data?.projectsFile.projects ?? []).filter((project) => !project.archived);

  const go = (path: string) => {
    close();
    navigate(path);
  };

  return (
    <Command label="Palette de commandes" filter={paletteFilter} loop>
      <div className="cmdk-input-wrap">
        <Icon name="search" size={16} />
        <Command.Input
          className="cmdk-input"
          aria-label="Rechercher un dépôt, un ticket ou une action"
          placeholder="Rechercher un dépôt, un ticket ou une action…"
          value={query}
          onValueChange={setQuery}
        />
        <button type="button" className="kbd" onClick={close} aria-label="Fermer la palette">
          Échap
        </button>
      </div>
      <Command.List className="cmdk-list">
        <Command.Empty className="banner-sub p-3">Aucun résultat pour « {query} »</Command.Empty>
        <Command.Group heading="Navigation" className="cmdk-group">
          <Command.Item className="cmdk-item" keywords={['dépôts', 'radar']} onSelect={() => go('/')}>
            Aller au Portefeuille
          </Command.Item>
          <Command.Item className="cmdk-item" keywords={['tickets', 'kanban']} onSelect={() => go('/backlog')}>
            Aller au Backlog
          </Command.Item>
          <Command.Item className="cmdk-item" keywords={['gates', 'passages']} onSelect={() => go('/journal')}>
            Aller au Journal des passages
          </Command.Item>
        </Command.Group>
        <Command.Group heading="Actions" className="cmdk-group">
          <Command.Item className="cmdk-item" keywords={['projet', 'depot', 'nouveau']} onSelect={() => open({ type: 'add-project' })}>
            Ajouter un dépôt (+ Projet)
          </Command.Item>
          <Command.Item className="cmdk-item" keywords={['drive', 'google', 'connexion']} onSelect={() => open({ type: 'settings' })}>
            Ouvrir les paramètres Google Drive
          </Command.Item>
        </Command.Group>
        <Command.Group heading="Dépôts" className="cmdk-group">
          {projects.map((project) => (
            <Command.Item
              key={`fiche-${project.id}`}
              className="cmdk-item"
              keywords={[project.id]}
              onSelect={() => go(`/projet/${project.id}`)}
            >
              Ouvrir la fiche {project.name}
            </Command.Item>
          ))}
          {projects
            .filter((project) => project.type === 'app-3-branches')
            .flatMap((project) =>
              project.branches.map((branch) => (
                <Command.Item
                  key={`${project.id}-${branch}`}
                  className="cmdk-item"
                  keywords={[project.id, 'branche']}
                  onSelect={() => open({ type: 'branch', target: { projectId: project.id, branch } })}
                >
                  Inspecter {project.name} › {branch}
                </Command.Item>
              )),
            )}
        </Command.Group>
      </Command.List>
    </Command>
  );
}

/** Palette Ctrl+K globale (cmdk) : navigation et actions opérationnelles depuis toutes les vues. */
export function CommandPalette() {
  const { active } = useUi();
  if (active?.type !== 'palette') return null;
  return (
    <Modal
      variant="palette"
      hideHeader
      title="Palette de commandes"
      description="Rechercher un dépôt, un ticket ou une action ; flèches pour naviguer, Entrée pour valider."
    >
      <PaletteBody />
    </Modal>
  );
}
