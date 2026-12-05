import { describe, expect, it } from 'vitest';
import { matchesQuery, normalizeText, paletteFilter } from './search';

describe('search', () => {
  it('ignore accents et casse', () => {
    expect(normalizeText('  Écran Ça-Été ')).toBe('ecran ca-ete');
    expect(matchesQuery('Ajouter un dépôt', 'depot')).toBe(true);
    expect(matchesQuery('Atelier_Chasse_Brume_site', 'CHASSE')).toBe(true);
  });

  it('exige tous les mots et accepte une requête vide', () => {
    expect(matchesQuery('Inspecter Atelier validation', 'inspecter validation')).toBe(true);
    expect(matchesQuery('Inspecter Atelier validation', 'inspecter master')).toBe(false);
    expect(matchesQuery('quoi que ce soit', '   ')).toBe(true);
  });

  it('expose un score cmdk binaire qui inclut les mots-clés', () => {
    expect(paletteFilter('Backlog', 'tickets', ['Tickets'])).toBe(1);
    expect(paletteFilter('Backlog', 'journal')).toBe(0);
  });
});
