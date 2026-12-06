import { useNavigate, useParams } from 'react-router-dom';
import { AsyncView } from '../components/features/AsyncView';
import { ProjectBranches } from '../components/features/ProjectBranches';
import { ProjectGates } from '../components/features/ProjectGates';
import { ProjectHeader } from '../components/features/ProjectHeader';
import { ProjectScenarios } from '../components/features/ProjectScenarios';
import { ProjectTickets } from '../components/features/ProjectTickets';
import { PageHeader } from '../components/ui/PageHeader';
import { EmptyState } from '../components/ui/StateViews';
import { useWorkspace } from '../hooks/useWorkspace';

/** Écran 2 — Fiche Projet (`/#/projet/:id`) : tripartition, comparaison branches, passages et tickets. */
export function ProjectPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data, now } = useWorkspace();
  const project = data?.projectsFile.projects.find((item) => item.id === id);

  return (
    <div>
      <PageHeader
        title={project?.name ?? 'Fiche projet'}
        subtitle="Tripartition, comparaison des branches, passages et tickets liés."
      />
      <AsyncView>
        {(loaded) => {
          const current = loaded.projectsFile.projects.find((item) => item.id === id);
          if (!current) {
            return (
              <EmptyState
                title="Projet introuvable"
                text="Aucun dépôt ne correspond à cet identifiant."
                actionLabel="Retour au Portefeuille"
                onAction={() => navigate('/')}
              />
            );
          }
          const repo = loaded.snapshot?.repositories.find((item) => item.project_id === current.id);
          return (
            <>
              <ProjectHeader project={current} repo={repo} />
              <ProjectBranches project={current} repo={repo} now={now} />
              <div className="project-bottom-grid mb-4">
                <ProjectGates project={current} gates={loaded.gatesFile.gates} now={now} />
                <ProjectTickets project={current} tickets={loaded.ticketsFile.tickets} />
              </div>
              <ProjectScenarios project={current} repo={repo} />
            </>
          );
        }}
      </AsyncView>
    </div>
  );
}
