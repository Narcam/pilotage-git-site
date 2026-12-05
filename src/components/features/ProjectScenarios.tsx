import { useState } from 'react';
import {
  buildProjectScenarios,
  type CommandStep,
  type ProjectCommandsModel,
  type ScenarioColumnKey,
} from '../../lib/commands';
import type { Project, RepositorySnapshot } from '../../lib/schemas';
import { CopyButton } from '../ui/CopyButton';

interface ProjectScenariosProps {
  project: Project;
  repo: RepositorySnapshot | undefined;
}

const COLUMN_BADGE_CLASS: Record<ScenarioColumnKey, string> = {
  dev: 'badge badge--dev',
  validation: 'badge badge--val',
  master: 'badge badge--master',
};

function findActiveStep(model: ProjectCommandsModel, stepId: string | null): CommandStep {
  const allSteps =
    model.mode === 'mono-branch'
      ? model.steps
      : model.columns.flatMap((col) => col.groups.flatMap((group) => group.steps));

  return (
    allSteps.find((step) => step.id === stepId) ??
    allSteps.find((step) => step.id === model.defaultStepId) ??
    allSteps[0]!
  );
}

/** Bloc de commandes PowerShell par environnement avec zone d'aperçu unique (lecture seule). */
export function ProjectScenarios({ project, repo }: ProjectScenariosProps) {
  const model = buildProjectScenarios(project, repo);
  const [selected, setSelected] = useState<{ projectId: string; stepId: string } | null>(null);

  const requestedStepId = selected?.projectId === project.id ? selected.stepId : model.defaultStepId;
  const activeStep = findActiveStep(model, requestedStepId);

  const renderStepButton = (step: CommandStep) => {
    const isActive = step.id === activeStep.id;
    return (
      <button
        key={step.id}
        type="button"
        className="btn btn-sm scenario-step-btn"
        aria-pressed={isActive}
        onClick={() => setSelected({ projectId: project.id, stepId: step.id })}
      >
        {step.label}
      </button>
    );
  };

  return (
    <section className="card mb-4" aria-label="Commandes PowerShell">
      <div className="repo-card-head mb-3">
        <h2 className="state-title m-0">Commandes PowerShell</h2>
        <span className="banner-sub">Monolignes Windows prêtes à copier (lecture seule)</span>
      </div>

      {model.mode === 'three-columns' ? (
        <div className="scenario-columns">
          {model.columns.map((col) => (
            <div key={col.key} className={`scenario-col scenario-col--${col.key}`}>
              <div className="scenario-col-head">
                <span className={COLUMN_BADGE_CLASS[col.key]}>{col.label}</span>
              </div>
              <div className="flex flex-col gap-3">
                {col.groups.map((group) => (
                  <div key={group.id} className="scenario-group-block">
                    <h3 className="drawer-section">{group.title}</h3>
                    <div className="scenario-steps">{group.steps.map(renderStepButton)}</div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="scenario-steps">{model.steps.map(renderStepButton)}</div>
      )}

      <div className="scenario-preview" aria-live="polite">
        <div className="scenario-preview-head">
          <div className="scenario-preview-meta">
            <h3 className="scenario-preview-title">{activeStep.label}</h3>
            <p className="banner-sub">{activeStep.description}</p>
          </div>
          <CopyButton value={activeStep.command} label="Copier" ariaLabel={`Copier : ${activeStep.label}`} />
        </div>
        <pre className="code-block code-block--scroll">
          <code>{activeStep.command}</code>
        </pre>
      </div>
    </section>
  );
}
