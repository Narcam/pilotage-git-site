import { z } from 'zod';

z.config({ jitless: true });

// --- 1. Variables d'environnement ---
export const EnvSchema = z.object({
  VITE_GOOGLE_CLIENT_ID: z.string().trim().min(1).optional(),
  VITE_DRIVE_FOLDER_ID: z.string().trim().min(1).optional(),
  VITE_FIXTURE_MODE: z.enum(['true', 'false']).optional(),
});
export type AppEnv = z.infer<typeof EnvSchema>;

// --- 2. projects.json (Propriétaire : App web via Drive v3) ---
export const ProjectTypeSchema = z.enum(['app-3-branches', 'mono-branche']);
export type ProjectType = z.infer<typeof ProjectTypeSchema>;

export const ProjectSchema = z.object({
  id: z.string().trim().min(1),
  name: z.string().trim().min(1),
  type: ProjectTypeSchema,
  local_path: z.string().trim().min(1),
  pilotage_path: z.string().trim().min(1).nullable().default(null),
  data_path: z.string().trim().min(1).nullable().default(null),
  branches: z.array(z.string().trim().min(1)).min(1),
  url_validation: z.string().url().nullable().default(null),
  url_prod: z.string().url().nullable().default(null),
  autosync: z.boolean().default(false),
  archived: z.boolean().default(false),
});
export type Project = z.infer<typeof ProjectSchema>;

export const ProjectsFileSchema = z.object({
  schema_version: z.literal(1),
  projects: z.array(ProjectSchema),
});
export type ProjectsFile = z.infer<typeof ProjectsFileSchema>;

// --- 3. tickets.json (Propriétaire : App web via Drive v3) ---
export const TicketTypeSchema = z.enum(['bug', 'evolution', 'dette']);
export const TicketPrioritySchema = z.enum(['critique', 'haute', 'normale', 'basse']);
export const TicketStatusSchema = z.enum(['a_faire', 'en_attente', 'en_cours', 'en_validation', 'termine']);

export type TicketType = z.infer<typeof TicketTypeSchema>;
export type TicketPriority = z.infer<typeof TicketPrioritySchema>;
export type TicketStatus = z.infer<typeof TicketStatusSchema>;

export const TicketSchema = z.object({
  id: z.string().trim().min(1),
  project_id: z.string().trim().min(1),
  title: z.string().trim().min(1),
  description: z.string().default(''),
  type: TicketTypeSchema,
  priority: TicketPrioritySchema,
  status: TicketStatusSchema,
  linked_branch: z.string().trim().min(1).nullable().default(null),
  linked_commit: z.string().trim().min(1).nullable().default(null),
  order: z.number().int().nullable().default(null),
  archived: z.boolean().default(false),
  created_at: z.string().min(1),
  updated_at: z.string().min(1),
});
export type Ticket = z.infer<typeof TicketSchema>;

export const TicketsFileSchema = z.object({
  schema_version: z.literal(1),
  tickets: z.array(TicketSchema),
});
export type TicketsFile = z.infer<typeof TicketsFileSchema>;

// --- 4. gates.json (Propriétaire : App web via Drive v3) ---
export const GateFromBranchSchema = z.enum(['dev', 'validation']);
export const GateToBranchSchema = z.enum(['validation', 'master']);
export const ValidatorVerdictSchema = z.enum(['GO', 'NO-GO', 'EN_ATTENTE']);
export const HumanRecetteSchema = z.enum(['VALIDE', 'REFUSE', 'EN_ATTENTE']);

export type ValidatorVerdict = z.infer<typeof ValidatorVerdictSchema>;
export type HumanRecette = z.infer<typeof HumanRecetteSchema>;

export const GateSchema = z.object({
  id: z.string().trim().min(1),
  project_id: z.string().trim().min(1),
  from_branch: GateFromBranchSchema,
  to_branch: GateToBranchSchema,
  phase: z.string().trim().min(1),
  commit_hash: z.string().trim().min(1),
  tag: z.string().trim().min(1).nullable().default(null),
  validator_verdict: ValidatorVerdictSchema,
  human_recette: HumanRecetteSchema,
  notes: z.string().default(''),
  linked_ticket_ids: z.array(z.string().trim().min(1)).default([]),
  archived: z.boolean().default(false),
  created_at: z.string().min(1),
  updated_at: z.string().min(1),
});
export type Gate = z.infer<typeof GateSchema>;

export const GatesFileSchema = z.object({
  schema_version: z.literal(1),
  gates: z.array(GateSchema),
});
export type GatesFile = z.infer<typeof GatesFileSchema>;

// --- 5. git_snapshot.json (Propriétaire : scan_git_repos.py, lecture seule côté App) ---
export const AutosyncAlertSchema = z.object({
  repo: z.string(),
  level: z.enum(['CONFLIT', 'ERREUR']),
  timestamp: z.string(),
  message: z.string(),
  raw: z.string(),
});
export type AutosyncAlert = z.infer<typeof AutosyncAlertSchema>;

export const CommitSummarySchema = z.object({
  short_hash: z.string(),
  hash: z.string(),
  date: z.string(),
  message: z.string(),
});
export type CommitSummary = z.infer<typeof CommitSummarySchema>;

export const BranchSnapshotSchema = z.object({
  exists: z.boolean(),
  head: CommitSummarySchema.nullable(),
  recent_commits: z.array(CommitSummarySchema).default([]),
});
export type BranchSnapshot = z.infer<typeof BranchSnapshotSchema>;

export const RepositorySnapshotSchema = z.object({
  project_id: z.string(),
  name: z.string(),
  type: ProjectTypeSchema,
  exists: z.boolean(),
  current_branch: z.string().nullable(),
  dirty_files: z.array(z.string()).default([]),
  latest_tag: z.string().nullable(),
  branches: z.record(z.string(), BranchSnapshotSchema).default({}),
  ahead: z
    .object({
      dev_vs_validation: z.number().int().nonnegative().nullable().optional(),
      validation_vs_master: z.number().int().nonnegative().nullable().optional(),
    })
    .default({}),
  error: z.string().nullable().default(null),
});
export type RepositorySnapshot = z.infer<typeof RepositorySnapshotSchema>;

export const GitSnapshotSchema = z.object({
  schema_version: z.literal(1),
  generated_at: z.string().min(1),
  autosync: z.object({
    log_found: z.boolean(),
    alerts: z.array(AutosyncAlertSchema).default([]),
    recent_lines: z.array(z.string()).default([]),
  }),
  repositories: z.array(RepositorySnapshotSchema),
});
export type GitSnapshot = z.infer<typeof GitSnapshotSchema>;
