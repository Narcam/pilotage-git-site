import { useState } from 'react';
import { buildProjectScenarios, type CommandGroup, type CommandStep } from '../../lib/commands';
import type { Project, RepositorySnapshot } from '../../lib/schemas';
import { CopyButton } from '../ui/CopyButton';

interface BranchCommandsProps {
  project: Project;
  branch: string;
  repo: RepositorySnapshot | undefined;
}

function getBranchGroups(project: Project, branch: string, repo: RepositorySnapshot | undefined): CommandGroup[] {
  const model = buildProjectScenarios(project, repo);
  if (model.mode === 'mono-branch') {
    return [{ id: 'mono', title: 'Synchronisation & diagnostic', steps: model.steps }];
  }
  const col = model.columns.find((c) => c.key === branch) ?? model.columns[0];
  return col.groups;
}

/** Commandes PowerShell du tiroir de branche alignées sur `buildProjectScenarios`. */
export function BranchCommands({ project, branch, repo }: BranchCommandsProps) {
  const groups = getBranchGroups(project, branch, repo);
  const allSteps: CommandStep[] = groups.flatMap((group) => group.steps);
  const defaultStep =
    (branch === 'validation' ? allSteps.find((s) => s.id === 'val-serve') : undefined) ?? allSteps[0]!;

  const scope = `${project.id}:${branch}`;
  const [selected, setSelected] = useState<{ scope: string; stepId: string } | null>(null);
  const requestedId = selected?.scope === scope ? selected.stepId : defaultStep.id;
  const activeStep = allSteps.find((step) => step.id === requestedId) ?? defaultStep;

  return (
    <div className="flex flex-col gap-3">
      {groups.map((group) => (
        <div key={group.id} className="scenario-group-block">
          <h4 className="drawer-section">{group.title}</h4>
          <div className="scenario-steps">
            {group.steps.map((step) => (
              <button
                key={step.id}
                type="button"
                className="btn btn-sm scenario-step-btn"
                aria-pressed={step.id === activeStep.id}
                onClick={() => setSelected({ scope, stepId: step.id })}
              >
                {step.label}
              </button>
            ))}
          </div>
        </div>
      ))}

      <div className="scenario-preview" aria-live="polite">
        <div className="scenario-preview-head">
          <div className="scenario-preview-meta">
            <h4 className="scenario-preview-title">{activeStep.label}</h4>
            <p className="banner-sub">{activeStep.description}</p>
          </div>
          <CopyButton value={activeStep.command} label="Copier" ariaLabel={`Copier : ${activeStep.label}`} />
        </div>
        <pre className="code-block code-block--scroll">
          <code>{activeStep.command}</code>
        </pre>
      </div>
    </div>
  );
}
