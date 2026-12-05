/** Calcul de fraîcheur du relevé `git_snapshot.json` (seuil de péremption : 24 h). */
export const STALE_THRESHOLD_HOURS = 24;

const MS_PER_MINUTE = 60_000;
const MS_PER_HOUR = 3_600_000;
const MS_PER_DAY = 86_400_000;

export function snapshotAgeMs(generatedAt: string, now: Date): number {
  const generated = Date.parse(generatedAt);
  return Number.isNaN(generated) ? Number.POSITIVE_INFINITY : now.getTime() - generated;
}

/** `true` si le relevé a strictement plus de `thresholdHours` heures (ou une date illisible). */
export function isSnapshotStale(generatedAt: string, now: Date, thresholdHours = STALE_THRESHOLD_HOURS): boolean {
  return snapshotAgeMs(generatedAt, now) > thresholdHours * MS_PER_HOUR;
}

/** Libellé relatif court en français : « il y a 12 min », « il y a 3 h », « il y a 2 j ». */
export function formatAge(generatedAt: string, now: Date): string {
  const age = snapshotAgeMs(generatedAt, now);
  if (!Number.isFinite(age)) return 'date inconnue';
  if (age < MS_PER_MINUTE) return "à l'instant";
  if (age < MS_PER_HOUR) return `il y a ${Math.floor(age / MS_PER_MINUTE)} min`;
  if (age < MS_PER_DAY) return `il y a ${Math.floor(age / MS_PER_HOUR)} h`;
  return `il y a ${Math.floor(age / MS_PER_DAY)} j`;
}
