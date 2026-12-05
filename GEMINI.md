# GEMINI.md — Pilotage Git (Code applicatif)

## 1. Topologie 4 strates & Workflow Git
- **Pilotage (Hub Git privé) :** `D:\Antigravity_Hub\Pilotage_Git` (synchronisé automatiquement par `%USERPROFILE%\.gemini\config\autosync.bat`, zéro dossier `Données/` versionné).
- **Code applicatif (Sanctuaire Code) :** `D:\Antigravity\Pilotage_Git_site` (dépôt GitHub **public** pour GitHub Pages, géré manuellement hors `autosync.bat` via `sync_code.bat`).
- **Données métier (Pont Drive 100 % hors Git) :** `H:\Mon Drive\IA\Pilotage Git\Données` (zéro `.git`, `projects.json`, `tickets.json`, `gates.json`, `git_snapshot.json`).
- **Cycle de branches strict :** `dev` (développement quotidien) → `validation` (pré-production après **GO** de `@ag-web-validateur`) → `master` (production GitHub Pages après recette humaine + tag de phase).
- **Port local dédié :** `http://localhost:5174` (`npm run dev -- --port 5174 --strictPort`).

## 2. Stack technique & Architecture (Blueprint v2)
- **Framework** : React 19 + Vite + TypeScript (`strict: true`) — déploiement statique GitHub Pages avec **`HashRouter`** (`/#/`, `/#/projet/:id`, `/#/backlog`, `/#/journal`).
- **Styles & UI** : Tailwind CSS (tokens Precision Dark WCAG AA uniquement : `#4F46E5`, `#858E9E`), Radix UI / `<dialog>`, approche Mobile-First.
- **Données & Auth** : API Google Drive v3 (OAuth 2.0 via `VITE_GOOGLE_CLIENT_ID` injecté par Repository Variable GitHub), validation stricte **Zod** pour tous les JSON (`projects.json`, `tickets.json`, `gates.json`, `git_snapshot.json`).
- **Défense Drive v3 (couches 1 + 2 uniquement)** :
  - **Couche 1 (`BroadcastChannel` + repli `visibilitychange`/`focus`) :** coordination inter-onglets préservant tout brouillon local en cours.
  - **Couche 2 (contrôle *preflight* `headRevisionId` / `md5Checksum` avant `PATCH` + interception `409`/`412`) :** relit les métadonnées distantes avant upload et bloque tout écrasement silencieux.
  - **Couche 3 (`keepForever: true`) :** explicitement **non activée** sur Pilotage Git.
  - **Lecture seule stricte :** `git_snapshot.json` et l'état Git sont strictement en lecture seule côté App web (`WritableDataFileName` exclut `git_snapshot.json`).
- **Sécurité client & CI/CD** :
  - Balise **`<meta http-equiv="Content-Security-Policy" ...>`** stricte dans `index.html`.
  - Épinglage obligatoire de chaque action tierce dans `.github/workflows/deploy.yml` sur un **SHA complet (40 caractères hexadécimaux) + `# vX.Y.Z`**.
- **Tests & Qualité** : ESLint, Prettier, Vitest (unitaire/intégration), Playwright (E2E en mode Fixture isolé `?fixture=1` sur `1600 px`, `1024 px`, `390 px`).

### Architecture `src/`
- `src/pages/` : vues principales (Portefeuille, Fiche Projet, Backlog/Kanban, Journal des passages)
- `src/components/ui/` : briques atomiques accessibles (sans logique métier)
- `src/components/features/` : composants métier (< 150-200 lignes)
- `src/lib/` : client Google Drive, schémas Zod, détection de conflits, helpers purs
- `src/hooks/` : hooks React (`use*`)
- `src/types/` : types TypeScript partagés

## 3. Protocole & Standards
- **Exploration avant action** : inspecter `package.json`, `tsconfig.json` et les fichiers voisins avant toute modification.
- **Typage strict** : zéro `any` ; valider 100 % des données externes (Drive, formulaires, `import.meta.env`) via Zod.
- **4 états asynchrones obligatoires** : Chargement (skeleton), Succès, Vide (guidé), Erreur (clair + Réessayer, zéro stack trace).
- **Accessibilité (WCAG AA)** : HTML sémantique (`<button>`, `<a>`, `<label htmlFor>`), `focus-visible`, `aria-label` (y compris sur `cmdk`), cibles mobiles >= 44x44 px.
- **Sécurité** : zéro secret en dur (`.env.local` ignoré par `.gitignore`), zéro `dangerouslySetInnerHTML`, lecture seule stricte côté Git.

## 4. Boucle de vérification obligatoire (DoD)
1. `npx tsc --noEmit` (0 erreur)
2. `npm run lint` (0 erreur)
3. `npm test` (tests unitaires/E2E verts)
4. Contrôle visuel desktop/mobile & console navigateur (0 `console.error`, 0 requête 4xx/5xx inattendue)

## 5. Anti-patterns interdits
- Installer un paquet npm si le natif ou l'existant suffit.
- Utiliser `@ts-ignore`, `@ts-nocheck` ou `eslint-disable`.
- Laisser des `console.log` de débogage ou du code mort.
- Exécuter une commande destructive (`rm -rf`, `git reset --hard`) sans accord explicite.
