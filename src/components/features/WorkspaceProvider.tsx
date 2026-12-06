import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { WorkspaceContext, type WorkspaceContextValue } from '../../hooks/workspaceContext';
import { DriveAuthError, DriveConflictError, type WritableDataFileName } from '../../lib/driveClient';
import { DriveSetupError } from '../../lib/driveSource';
import { createRuntime, storeFolderId } from '../../lib/runtime';
import type { Gate, Project, Ticket } from '../../lib/schemas';
import { createTabSync, type TabSyncHandle } from '../../lib/tabSync';
import { formatTimeHms, toWorkspaceMessage } from '../../lib/workspaceHelpers';
import type { ConflictInfo, DriveMetaPair, LoadStatus, MutationResult, WorkspaceData } from '../../types';

/** Charge les 4 JSON, protège le brouillon local (BroadcastChannel + preflight Drive) et expose l'état. */
export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [runtime] = useState(() => createRuntime(window.location.search));
  const { source, auth } = runtime;
  const [status, setStatus] = useState<LoadStatus>('loading');
  const [data, setData] = useState<WorkspaceData | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [conflict, setConflict] = useState<ConflictInfo | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastRefreshedAt, setLastRefreshedAt] = useState<string | null>(null);
  const [refreshError, setRefreshError] = useState<string | null>(null);
  const dataRef = useRef<WorkspaceData | null>(null);
  const draftActiveRef = useRef(false);
  const draftRef = useRef<string | null>(null);
  const tabSyncRef = useRef<TabSyncHandle | null>(null);

  const applyLoaded = useCallback((next: WorkspaceData) => {
    dataRef.current = next;
    setData(next);
    setErrorMessage(null);
    setRefreshError(null);
    setStatus(next.projectsFile.projects.length > 0 ? 'success' : 'empty');
  }, []);

  const handleAuthError = useCallback(
    (error: unknown): boolean => {
      if (!(error instanceof DriveAuthError)) return false;
      if (error.status === 401) auth.clearToken();
      setErrorMessage(toWorkspaceMessage(error));
      setStatus('signed_out');
      return true;
    },
    [auth],
  );

  const fetchData = useCallback(
    (options?: { retry?: boolean; silent?: boolean }): Promise<void> =>
      source.load({ retry: options?.retry }).then(applyLoaded, (error: unknown) => {
        if (handleAuthError(error)) return;
        if (options?.silent && dataRef.current) return;
        setErrorMessage(toWorkspaceMessage(error));
        setStatus(error instanceof DriveSetupError ? 'signed_out' : 'error');
      }),
    [applyLoaded, handleAuthError, source],
  );

  useEffect(() => { void fetchData(); }, [fetchData]);

  useEffect(() => {
    const handle = createTabSync(
      (event) => {
        if (draftActiveRef.current) setConflict({ kind: 'tab', fileName: event.fileName });
        else void fetchData({ silent: true });
      },
      undefined,
      () => { if (!draftActiveRef.current) void fetchData({ silent: true }); },
    );
    tabSyncRef.current = handle;
    return () => { handle.close(); tabSyncRef.current = null; };
  }, [fetchData]);

  const retry = useCallback(() => { setStatus('loading'); void fetchData({ retry: true }); }, [fetchData]);

  const reloadFromDrive = useCallback(async (): Promise<MutationResult> => {
    setConflict(null);
    setRefreshError(null);
    setIsRefreshing(true);
    try {
      const next = await source.load({ retry: true });
      applyLoaded(next);
      setLastRefreshedAt(formatTimeHms(new Date()));
      return { ok: true };
    } catch (error) {
      const isAuthIssue = handleAuthError(error) || error instanceof DriveSetupError;
      const message = isAuthIssue
        ? 'Session Google Drive expirée ou non autorisée : reconnectez-vous dans Paramètres.'
        : toWorkspaceMessage(error);
      if (!(error instanceof DriveAuthError)) setRefreshError(message);
      return { ok: false, message };
    } finally {
      setIsRefreshing(false);
    }
  }, [applyLoaded, handleAuthError, source]);

  const commitMutation = useCallback(
    async (
      fileName: WritableDataFileName,
      persist: (current: WorkspaceData) => Promise<{ next: WorkspaceData; meta: DriveMetaPair }>,
    ): Promise<MutationResult> => {
      const current = dataRef.current;
      if (!current) return { ok: false, message: 'Données non chargées : réessayez après le chargement.' };
      try {
        const { next, meta } = await persist(current);
        applyLoaded(next);
        setConflict(null);
        tabSyncRef.current?.notifyFileUpdated(fileName, meta.headRevisionId);
        return { ok: true };
      } catch (error) {
        handleAuthError(error);
        if (error instanceof DriveConflictError) {
          setConflict({ kind: 'preflight', fileName: error.fileName });
          return { ok: false, message: 'Une version plus récente existe sur Drive : votre brouillon est conservé.' };
        }
        return { ok: false, message: toWorkspaceMessage(error) };
      }
    },
    [applyLoaded, handleAuthError],
  );

  const addProject = useCallback(
    (project: Project) => commitMutation('projects.json', async (current) => {
      const projectsFile = { ...current.projectsFile, projects: [...current.projectsFile.projects, project] };
      const meta = await source.saveProjects(projectsFile, current.projectsMeta);
      return { next: { ...current, projectsFile, projectsMeta: meta }, meta };
    }),
    [commitMutation, source],
  );

  const updateProject = useCallback(
    (project: Project) => commitMutation('projects.json', async (current) => {
      const projects = current.projectsFile.projects.map((item) => (item.id === project.id ? project : item));
      const projectsFile = { ...current.projectsFile, projects };
      const meta = await source.saveProjects(projectsFile, current.projectsMeta);
      return { next: { ...current, projectsFile, projectsMeta: meta }, meta };
    }),
    [commitMutation, source],
  );

  const saveTickets = useCallback(
    (tickets: Ticket[]) => commitMutation('tickets.json', async (current) => {
      const ticketsFile = { ...current.ticketsFile, tickets };
      const meta = await source.saveTickets(ticketsFile, current.ticketsMeta);
      return { next: { ...current, ticketsFile, ticketsMeta: meta }, meta };
    }),
    [commitMutation, source],
  );

  const addGate = useCallback(
    (gate: Gate) => commitMutation('gates.json', async (current) => {
      const gatesFile = { ...current.gatesFile, gates: [gate, ...current.gatesFile.gates] };
      const meta = await source.saveGates(gatesFile, current.gatesMeta);
      return { next: { ...current, gatesFile, gatesMeta: meta }, meta };
    }),
    [commitMutation, source],
  );

  const connectDrive = useCallback(
    async (folderId: string): Promise<string | null> => {
      storeFolderId(folderId);
      try {
        await auth.signIn();
      } catch (error) {
        return toWorkspaceMessage(error);
      }
      setStatus('loading');
      void fetchData();
      return null;
    },
    [auth, fetchData],
  );

  const dismissConflict = useCallback(() => setConflict(null), []);
  const setDraftActive = useCallback((active: boolean) => { draftActiveRef.current = active; }, []);
  const setDraftSnapshot = useCallback((json: string | null) => { draftRef.current = json; }, []);
  const getDraftSnapshot = useCallback(() => draftRef.current, []);

  const value = useMemo<WorkspaceContextValue>(
    () => ({
      status, data, errorMessage, isFixture: source.kind === 'fixture', now: source.now(), auth, conflict,
      isRefreshing, lastRefreshedAt, refreshError, retry, reloadFromDrive, dismissConflict, connectDrive,
      addProject, updateProject, saveTickets, addGate, setDraftActive, setDraftSnapshot, getDraftSnapshot,
    }),
    [
      status, data, errorMessage, source, auth, conflict, isRefreshing, lastRefreshedAt, refreshError, retry,
      reloadFromDrive, dismissConflict, connectDrive, addProject, updateProject, saveTickets, addGate,
      setDraftActive, setDraftSnapshot, getDraftSnapshot,
    ],
  );

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}
