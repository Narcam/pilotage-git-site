import { expect, test, type Page } from '@playwright/test';

const FIXTURE_URL = '/?fixture=1';
const FIXTURE_STORAGE_KEY = 'pilotage_git_fixture_state_v1';
const VIEWPORTS = [
  { name: 'desktop-1600', width: 1600, height: 900 },
  { name: 'tablet-1024', width: 1024, height: 768 },
  { name: 'mobile-390', width: 390, height: 844 },
] as const;

function attachConsoleErrorGuard(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      errors.push(`console.error: ${msg.text()}`);
    }
  });
  page.on('pageerror', (err) => {
    errors.push(`pageerror: ${err.message}`);
  });
  return errors;
}

test.describe('Pilotage Git — Porte V1 (Mode Fixture isolé)', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      window.localStorage.clear();
    });
  });

  test('Parcours 1 — Radar Portefeuille (8 dépôts), alerte CONFLIT autosync et tiroir de branche', async ({ page }) => {
    const errors = attachConsoleErrorGuard(page);
    await page.goto(FIXTURE_URL);

    // 1. Titre sémantique h1 et bandeau CONFLIT prioritaire sans masquer les 8 dépôts
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByText(/CONFLIT/i).first()).toBeVisible();
    await expect(page.getByText(/ChasseBrumeProjets/i).first()).toBeVisible();
    await expect(page.getByText(/Atelier_Chasse_Brume_site/i).first()).toBeVisible();
    await expect(page.getByText(/Pilotage_Git_site/i).first()).toBeVisible();
    await expect(page.getByText(/Pilotage_Videos_site/i).first()).toBeVisible();

    // 2. Dépôts mono-branche : aucun faux rail dev -> validation -> master + bouton Copier autosync.bat sur chaque carte
    await expect(page.getByRole('button', { name: /Copier autosync\.bat/i })).toHaveCount(5);
    for (const monoRepo of ['GeminiConfig', 'ChasseBrumeBible', 'ChasseBrumeProjets', 'PilotageGit', 'PilotageVideos']) {
      const card = page.locator('article, section, li').filter({ hasText: monoRepo }).first();
      await expect(card).toBeVisible();
      await expect(card.getByRole('button', { name: /validation/i })).toHaveCount(0);
      await expect(card.getByRole('button', { name: /Copier autosync\.bat/i })).toBeVisible();
    }

    // 3. Ouvrir le tiroir sur la pilule validation d'Atelier_Chasse_Brume_site
    const atelierCard = page.locator('article, section, li').filter({ hasText: 'Atelier_Chasse_Brume_site' }).first();
    await expect(atelierCard.getByRole('button', { name: /Copier sync_code\.bat/i })).toBeVisible();
    const validationBtn = atelierCard.getByRole('button', { name: /validation/i }).first();
    await validationBtn.click();

    const drawer = page.getByRole('dialog');
    await expect(drawer).toBeVisible();
    await expect(drawer.getByText(/a3f89e2/i)).toBeVisible();
    await expect(drawer.getByText(/http:\/\/localhost:5173/i)).toBeVisible();
    await expect(drawer.getByText(/--port 5173 --strictPort/i)).toBeVisible();
    await expect(drawer.getByRole('button', { name: '1. Commiter & pousser dev', exact: true })).toBeVisible();
    await expect(drawer.getByRole('button', { name: '4. Lancer serveur (:5173)', exact: true })).toHaveAttribute('aria-pressed', 'true');

    // Dépliage au clic d'un message de commit dans le tiroir
    const commitBtn = drawer.locator('button.expandable-text').first();
    await expect(commitBtn).toHaveAttribute('aria-expanded', 'false');
    await commitBtn.click();
    await expect(commitBtn).toHaveAttribute('aria-expanded', 'true');

    // 4. Fermer avec Échap et vérifier le retour du focus clavier
    await page.keyboard.press('Escape');
    await expect(drawer).toBeHidden();
    await expect(validationBtn).toBeFocused();

    expect(errors).toEqual([]);
  });

  test('Parcours 2 — Ajout de projet (+ Projet), collision de port (5173/5174/5175 -> 5176) et palette Ctrl+K', async ({ page }) => {
    const errors = attachConsoleErrorGuard(page);
    await page.goto(FIXTURE_URL);

    // 1. Ouvrir + Projet : premier port libre = 5176 (5173, 5174 et 5175 déjà attribués)
    await page.getByRole('button', { name: /^\+?\s*Projet$/i }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();

    const urlValidationInput = dialog.getByLabel(/URL de recette locale/i);
    await expect(urlValidationInput).toHaveValue('http://localhost:5176');

    // 2. Tester les collisions sur 5173, 5174 et 5175 puis corriger vers 5176 et persister
    await dialog.getByLabel(/Nom/i).fill('Nouvelle_App_Test_site');
    await dialog.getByLabel(/Code \(dépôt Git\)/i).fill('D:\\Antigravity\\Nouvelle_App_Test_site');

    for (const busyPort of [5173, 5174, 5175]) {
      await urlValidationInput.fill(`http://localhost:${busyPort}`);
      await expect(dialog.getByText(/collision|déjà utilisé|occupé/i)).toBeVisible();
    }

    await urlValidationInput.fill('http://localhost:5176');
    await dialog.getByRole('button', { name: /Enregistrer|Ajouter|Créer/i }).click();
    await expect(dialog).toBeHidden();

    // Persistance après rechargement (localStorage isolé Fixture)
    await expect(page.getByText('Nouvelle_App_Test_site')).toBeVisible();
    await page.reload();
    await expect(page.getByText('Nouvelle_App_Test_site')).toBeVisible();

    // 3. Palette Ctrl+K : aria-label explicite + recherche sans accent
    await page.keyboard.press('Control+k');
    const cmdInput = page.getByRole('combobox').or(page.getByRole('textbox', { name: /Rechercher/i })).first();
    await expect(cmdInput).toBeVisible();
    await expect(cmdInput).toHaveAttribute('aria-label', /.+/);

    await cmdInput.fill('chasse');
    await expect(page.getByText(/Atelier_Chasse_Brume_site/i).first()).toBeVisible();
    await page.keyboard.press('Escape');

    expect(errors).toEqual([]);
  });

  test('Parcours 5 — Résilience : Snapshot ancien (> 24 h), BroadcastChannel (couche 1) et preflight (couche 2)', async ({ page }) => {
    const errors = attachConsoleErrorGuard(page);

    // 1. Snapshot ancien (> 24 h) via paramètre de test Fixture
    await page.goto(`${FIXTURE_URL}&stale=1`);
    await expect(page.getByText(/Snapshot ancien/i)).toBeVisible();
    await expect(page.getByRole('button', { name: /^\+?\s*Projet$/i })).toBeEnabled();

    // 2. Couche 1 : Conflit multi-onglets (BroadcastChannel) pendant un brouillon ouvert
    await page.getByRole('button', { name: /^\+?\s*Projet$/i }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel(/Nom/i).fill('Brouillon_Important');
    await dialog.getByLabel(/Code \(dépôt Git\)/i).fill('D:\\Antigravity\\Brouillon_Important');

    await page.evaluate(() => {
      const ch = new BroadcastChannel('pilotage_git_sync_v1');
      ch.postMessage({
        type: 'FILE_UPDATED',
        fileName: 'projects.json',
        revisionId: 'fixture-rev-99',
        senderId: 'other-tab-e2e',
        timestamp: new Date().toISOString(),
      });
      ch.close();
    });

    await expect(page.getByText(/version.*plus récente|conflit/i).first()).toBeVisible();
    await expect(page.getByRole('button', { name: /Recharger la version Drive/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /Copier mon brouillon/i })).toBeVisible();
    await expect(dialog.getByLabel(/Nom/i)).toHaveValue('Brouillon_Important');

    // 3. Couche 2 : Dérive distante (headRevisionId / md5Checksum) détectée au preflight avant PATCH
    await page.evaluate((storageKey) => {
      const raw = window.localStorage.getItem(storageKey);
      if (!raw) return;
      const state = JSON.parse(raw);
      state.revisions['projects.json'] = 'fixture-rev-remote-conflict';
      state.md5Checksums['projects.json'] = 'fixture-md5-remote-conflict';
      window.localStorage.setItem(storageKey, JSON.stringify(state));
    }, FIXTURE_STORAGE_KEY);

    await dialog.getByRole('button', { name: /Enregistrer|Ajouter|Créer/i }).click();
    await expect(page.getByText(/version.*plus récente|conflit/i).first()).toBeVisible();
    await expect(dialog.getByLabel(/Nom/i)).toHaveValue('Brouillon_Important');

    expect(errors).toEqual([]);
  });

  for (const vp of VIEWPORTS) {
    test(`Responsive & 0 erreur console — ${vp.name} (${vp.width}x${vp.height})`, async ({ page }) => {
      const errors = attachConsoleErrorGuard(page);
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto(FIXTURE_URL);

      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

      // Aucun débordement horizontal sur le document
      const hasHorizontalOverflow = await page.evaluate(() => {
        return document.documentElement.scrollWidth > document.documentElement.clientWidth + 1;
      });
      expect(hasHorizontalOverflow).toBe(false);

      expect(errors).toEqual([]);
    });
  }
});
