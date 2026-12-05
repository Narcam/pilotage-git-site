import type { CommitSummary } from '../../lib/schemas';
import { Field } from '../ui/Field';

interface TicketGitFieldsProps {
  uid: string;
  branchOptions: readonly string[];
  recentCommits: readonly CommitSummary[];
  linkedBranch: string;
  linkedCommit: string;
  onBranchChange: (value: string) => void;
  onCommitChange: (value: string) => void;
}

/** Champs de liaison explicite Ticket ↔ Git (branche + 20 derniers commits du snapshot). */
export function TicketGitFields({
  uid,
  branchOptions,
  recentCommits,
  linkedBranch,
  linkedCommit,
  onBranchChange,
  onCommitChange,
}: TicketGitFieldsProps) {
  const commitExistsInList = !linkedCommit || recentCommits.some((c) => c.short_hash === linkedCommit);

  return (
    <>
      <Field id={`${uid}-branch`} label="Branche liée (optionnel)">
        <select
          id={`${uid}-branch`}
          className="select mono"
          value={linkedBranch}
          onChange={(e) => onBranchChange(e.target.value)}
        >
          <option value="">Aucune branche</option>
          {branchOptions.map((branch) => (
            <option key={branch} value={branch}>
              {branch}
            </option>
          ))}
        </select>
      </Field>

      <Field
        id={`${uid}-commit`}
        label="Commit lié (20 derniers commits du snapshot)"
        hint="Issu de git_snapshot.json (fonctionne même hors-ligne)."
      >
        <select
          id={`${uid}-commit`}
          className="select mono"
          value={linkedCommit}
          onChange={(e) => onCommitChange(e.target.value)}
        >
          <option value="">Aucun commit</option>
          {!commitExistsInList && <option value={linkedCommit}>{linkedCommit} (référence existante)</option>}
          {recentCommits.map((commit) => (
            <option key={commit.short_hash} value={commit.short_hash}>
              {commit.short_hash} — {commit.message}
            </option>
          ))}
        </select>
      </Field>
    </>
  );
}
