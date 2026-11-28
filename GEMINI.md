# GEMINI.md — Pilotage Git (Code applicatif)

## 1. Stack technique & Architecture
- **Framework** : React 19 + Vite + TypeScript (`strict: true`) — déploiement statique GitHub Pages
- **Styles & UI** : Tailwind CSS (tokens Precision Dark WCAG AA uniquement : `#4F46E5`, `#858E9E`), Radix UI / `<dialog>`, approche Mobile-First
- **Données & Auth** : API Google Drive v3 (OAuth 2.0 via `VITE_GOOGLE_CLIENT_ID`), verrouillage optimiste (`headRevisionId`) + `BroadcastChannel`, validation stricte **Zod** pour tous les JSON (`projects.json`, `tickets.json`, `gates.json`, `git_snapshot.json`)
- **Tests & Qualité** : ESLint, Prettier, Vitest (unitaire/intégration), Playwright (E2E sur 1600 px, 1024 px, 390 px)
- **Port local dédié** : `http://localhost:5174` (`--port 5174 --strictPort`)

### Architecture `src/`
- `src/pages/` : vues principales (Portefeuille, Fiche Projet, Backlog/Kanban, Journal des passages)
- `src/components/ui/` : briques atomiques accessibles (sans logique métier)
- `src/components/features/` : composants métier (< 150-200 lignes)
- `src/lib/` : client Google Drive, schémas Zod, détection de conflits, helpers purs
- `src/hooks/` : hooks React (`use*`)
- `src/types/` : types TypeScript partagés

## 2. Protocole & Standards
- **Exploration avant action** : inspecter `package.json`, `tsconfig.json` et les fichiers voisins avant toute modification.
- **Typage strict** : zéro `any` ; valider 100 % des données externes (Drive, formulaires, `import.meta.env`) via Zod.
- **4 états asynchrones obligatoires** : Chargement (skeleton), Succès, Vide (guidé), Erreur (clair + Réessayer, zéro stack trace).
- **Accessibilité (WCAG AA)** : HTML sémantique (`<button>`, `<a>`, `<label htmlFor>`), `focus-visible`, `aria-label` (y compris sur `cmdk`), cibles mobiles >= 44x44 px.
- **Sécurité** : zéro secret en dur, zéro `dangerouslySetInnerHTML`, lecture seule stricte côté Git (jamais de commande d'écriture Git depuis l'UI).

## 3. Boucle de vérification obligatoire (DoD)
1. `npx tsc --noEmit` (0 erreur)
2. `npm run lint` (0 erreur)
3. `npm test` (tests unitaires/E2E verts)
4. Contrôle visuel desktop/mobile & console navigateur (0 `console.error`, 0 requête 4xx/5xx inattendue)

## 4. Anti-patterns interdits
- Installer un paquet npm si le natif ou l'existant suffit.
- Utiliser `@ts-ignore`, `@ts-nocheck` ou `eslint-disable`.
- Laisser des `console.log` de débogage ou du code mort.
- Exécuter une commande destructive (`rm -rf`, `git reset --hard`) sans accord explicite.
