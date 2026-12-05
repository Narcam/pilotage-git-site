import type { GatesFile, GitSnapshot, ProjectsFile, TicketsFile } from '../lib/schemas';

export type LoadStatus = 'loading' | 'success' | 'empty' | 'error' | 'signed_out';
export type RepoFilter = 'all' | 'alerts' | 'apps' | 'mono';
export type FixtureScenario = 'normal' | 'loading' | 'empty' | 'error';

export interface DriveMetaPair {
  headRevisionId: string | null;
  md5Checksum: string | null;
}

export interface WorkspaceData {
  projectsFile: ProjectsFile;
  ticketsFile: TicketsFile;
  gatesFile: GatesFile;
  snapshot: GitSnapshot | null;
  projectsMeta: DriveMetaPair;
  ticketsMeta: DriveMetaPair;
  gatesMeta: DriveMetaPair;
}

export interface DataSource {
  readonly kind: 'fixture' | 'drive';
  now: () => Date;
  load: (options?: { retry?: boolean }) => Promise<WorkspaceData>;
  saveProjects: (file: ProjectsFile, expected: DriveMetaPair) => Promise<DriveMetaPair>;
  saveTickets: (file: TicketsFile, expected: DriveMetaPair) => Promise<DriveMetaPair>;
  saveGates: (file: GatesFile, expected: DriveMetaPair) => Promise<DriveMetaPair>;
}

export type ConflictKind = 'tab' | 'preflight';

export interface ConflictInfo {
  kind: ConflictKind;
  fileName: string;
}

export interface BranchTarget {
  projectId: string;
  branch: string;
}

export type ActiveDialog =
  | { type: 'palette' }
  | { type: 'add-project' }
  | { type: 'settings' }
  | { type: 'branch'; target: BranchTarget }
  | { type: 'ticket'; ticketId: string }
  | { type: 'add-gate'; projectId?: string; defaultFromBranch?: 'dev' | 'validation' }
  | { type: 'inspect'; repoName: string };

export type MutationResult = { ok: true } | { ok: false; message: string };
export type AddProjectResult = MutationResult;
