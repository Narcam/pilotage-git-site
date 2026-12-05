import { ZodError } from 'zod';

/** Traduit une erreur technique en message utilisateur court et lisible (zéro stack trace). */
export function toWorkspaceMessage(error: unknown): string {
  if (error instanceof ZodError) return 'Un fichier Drive ne respecte pas le schéma attendu.';
  return error instanceof Error ? error.message : 'Erreur inconnue.';
}

/** Formate un horodatage local court `HH:mm:ss` pour le retour visuel de rafraîchissement. */
export function formatTimeHms(date: Date): string {
  return date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}
