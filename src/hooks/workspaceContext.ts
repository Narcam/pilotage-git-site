import { createContext } from 'react';
import type { DriveAuth } from '../lib/driveAuth';
import type { Project } from '../lib/schemas';
import type { AddProjectResult, ConflictInfo, LoadStatus, WorkspaceData } from '../types';

export interface WorkspaceContextValue {
  status: LoadStatus;
  data: WorkspaceData | null;
  errorMessage: string | null;
  isFixture: boolean;
  now: Date;
  auth: DriveAuth;
  conflict: ConflictInfo | null;
  retry: () => void;
  reloadFromDrive: () => void;
  dismissConflict: () => void;
  connectDrive: (folderId: string) => Promise<string | null>;
  addProject: (project: Project) => Promise<AddProjectResult>;
  setDraftActive: (active: boolean) => void;
  setDraftSnapshot: (json: string | null) => void;
  getDraftSnapshot: () => string | null;
}

export const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);
