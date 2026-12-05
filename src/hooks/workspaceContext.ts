import { createContext } from 'react';
import type { DriveAuth } from '../lib/driveAuth';
import type { Gate, Project, Ticket } from '../lib/schemas';
import type { ConflictInfo, LoadStatus, MutationResult, WorkspaceData } from '../types';

export interface WorkspaceContextValue {
  status: LoadStatus;
  data: WorkspaceData | null;
  errorMessage: string | null;
  isFixture: boolean;
  now: Date;
  auth: DriveAuth;
  conflict: ConflictInfo | null;
  isRefreshing: boolean;
  lastRefreshedAt: string | null;
  refreshError: string | null;
  retry: () => void;
  reloadFromDrive: () => Promise<MutationResult>;
  dismissConflict: () => void;
  connectDrive: (folderId: string) => Promise<string | null>;
  addProject: (project: Project) => Promise<MutationResult>;
  updateProject: (project: Project) => Promise<MutationResult>;
  saveTickets: (tickets: Ticket[]) => Promise<MutationResult>;
  addGate: (gate: Gate) => Promise<MutationResult>;
  setDraftActive: (active: boolean) => void;
  setDraftSnapshot: (json: string | null) => void;
  getDraftSnapshot: () => string | null;
}

export const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);
