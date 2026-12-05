/** Normalise un texte pour une recherche insensible à la casse et aux accents. */
export function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();
}

/** Tous les mots de `query` doivent apparaître dans `haystack` (ordre indifférent). */
export function matchesQuery(haystack: string, query: string): boolean {
  const tokens = normalizeText(query).split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return true;
  const target = normalizeText(haystack);
  return tokens.every((token) => target.includes(token));
}

/** Filtre `cmdk` : 1 si l'entrée correspond (accents ignorés), 0 sinon. */
export function paletteFilter(value: string, search: string, keywords?: string[]): number {
  return matchesQuery([value, ...(keywords ?? [])].join(' '), search) ? 1 : 0;
}
