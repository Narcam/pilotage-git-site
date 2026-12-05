import { describe, expect, it } from 'vitest';
import { FIXTURE_REFERENCE_ISO, FIXTURE_STALE_SNAPSHOT_ISO } from './fixtureData';
import { formatAge, isSnapshotStale, snapshotAgeMs } from './freshness';

const now = new Date(FIXTURE_REFERENCE_ISO);

describe('freshness', () => {
  it('considère le relevé du 28/11 18:03 comme frais à 18:15 (il y a 12 min)', () => {
    expect(isSnapshotStale('2026-11-28T18:03:00Z', now)).toBe(false);
    expect(formatAge('2026-11-28T18:03:00Z', now)).toBe('il y a 12 min');
  });

  it('bascule en ancien strictement au-delà de 24 h', () => {
    expect(isSnapshotStale('2026-11-27T18:15:00Z', now)).toBe(false);
    expect(isSnapshotStale('2026-11-27T18:14:59Z', now)).toBe(true);
  });

  it('marque le snapshot figé du 26/11 comme ancien (il y a 2 j)', () => {
    expect(isSnapshotStale(FIXTURE_STALE_SNAPSHOT_ISO, now)).toBe(true);
    expect(formatAge(FIXTURE_STALE_SNAPSHOT_ISO, now)).toBe('il y a 2 j');
  });

  it('gère les heures, l instant et les dates illisibles', () => {
    expect(formatAge('2026-11-28T15:15:00Z', now)).toBe('il y a 3 h');
    expect(formatAge('2026-11-28T18:14:40Z', now)).toBe("à l'instant");
    expect(snapshotAgeMs('pas-une-date', now)).toBe(Number.POSITIVE_INFINITY);
    expect(isSnapshotStale('pas-une-date', now)).toBe(true);
    expect(formatAge('pas-une-date', now)).toBe('date inconnue');
  });
});
