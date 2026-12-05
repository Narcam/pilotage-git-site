import { buildProjectScenarios } from '../../lib/commands';
import type { Project, RepositorySnapshot } from '../../lib/schemas';
import { CommandBlock } from '../ui/CommandBlock';

interface ProjectScenariosProps {
  project: Project;
  repo: RepositorySnapshot | undefined;
}

/** Bloc chronologique de scénarios PowerShell Windows autonomes (copie uniquement, zéro exécution). */
export function ProjectScenarios({ project, repo }: ProjectScenariosProps) {
  const scenarios = buildProjectScenarios(project, repo);

  return (
    <section className="card mb-4" aria-label="Scénarios PowerShell copiables">
      <div className="repo-card-head mb-3">
        <h2 className="state-title m-0">Scénarios PowerShell autonomes</h2>
        <span className="banner-sub">Monolignes Windows prêtes à copier (lecture seule)</span>
      </div>
      <div className="flex flex-col gap-4">
        {scenarios.map((scenario) => (
          <div key={scenario.id} className="scenario-group">
            <h3 className="drawer-section">{scenario.title}</h3>
            <div className="flex flex-col gap-3">
              {scenario.items.map((item) => (
                <div key={item.label} className="flex flex-col gap-1">
                  <span className="banner-sub">{item.label}</span>
                  <CommandBlock command={item.command} label={item.label} />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
