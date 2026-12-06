import { expect, test, type Page } from '@playwright/test';

const FIXTURE_URL = '/?fixture=1';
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

test.describe('Pilotage Git — Phase P3 (Mode Fixture isolé)', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      window.localStorage.clear();
    });
  });

  test('Parcours 4 — Consignation passage sur Fiche Projet, Journal des passages, filtres, compteur et persistance', async ({
    page,
  }) => {
    const errors = attachConsoleErrorGuard(page);
    await page.goto(`${FIXTURE_URL}#/projet/pilotage-git-site`);

    await page.getByRole('button', { name: 'Consigner un passage' }).first().click();
    const modal = page.getByRole('dialog');
    await expect(modal).toBeVisible();
    await modal.getByLabel(/Phase/i).fill('P3');
    await modal.getByLabel(/Verdict/i).selectOption('GO');
    await modal.getByLabel(/Recette humaine/i).selectOption('EN_ATTENTE');
    await modal.getByLabel(/Notes/i).fill('Passage P3 consigné pour Journal');
    await modal.getByRole('button', { name: 'Enregistrer le passage' }).click();
    await expect(modal).toBeHidden();

    await page.goto(`${FIXTURE_URL}#/journal`);
    await expect(page.getByRole('heading', { level: 1, name: /Journal des passages/i })).toBeVisible();
    await expect(page.getByText('5 passages')).toBeVisible();
    await expect(page.locator('.gate-card').first()).toContainText('Passage P3 consigné pour Journal');

    await page.getByLabel('Verdict').selectOption('NO-GO');
    await expect(page.getByText('1 passage')).toBeVisible();

    await page.getByLabel('Verdict').selectOption('pending_recette');
    await expect(page.getByText('2 passages')).toBeVisible();

    await page.getByLabel('Projet').selectOption('pilotage-git-site');
    await expect(page.getByText('1 passage')).toBeVisible();

    await page.reload();
    await expect(page.getByText('Passage P3 consigné pour Journal')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('Backlog — Projet virtuel Général (libellé Général, champs Git masqués) et filtre par catégorie', async ({
    page,
  }) => {
    const errors = attachConsoleErrorGuard(page);
    await page.goto(`${FIXTURE_URL}#/backlog`);

    const todoCol = page.getByRole('region', { name: 'Colonne À faire' });
    await todoCol.getByRole('button', { name: /\+ Ajouter un ticket/i }).click();
    await todoCol.getByLabel(/Titre du nouveau ticket/i).fill('Tâche transverse Général');
    await todoCol.getByLabel(/Projet du nouveau ticket/i).selectOption('general');
    await todoCol.getByRole('button', { name: 'Ajouter', exact: true }).click();

    const generalCard = todoCol.locator('article').filter({ hasText: 'Tâche transverse Général' });
    await expect(generalCard).toBeVisible();
    await expect(generalCard.getByText('Général', { exact: true })).toBeVisible();

    await todoCol.getByRole('button', { name: 'Tâche transverse Général' }).click();
    const drawer = page.getByRole('dialog');
    await expect(drawer.getByText(/aucune liaison branche ou commit Git/i)).toBeVisible();
    await expect(drawer.getByLabel(/Branche liée/i)).toHaveCount(0);
    await page.keyboard.press('Escape');

    await page.getByLabel('Catégorie').selectOption('general');
    await expect(todoCol.getByText('Tâche transverse Général')).toBeVisible();
    await expect(todoCol.getByText('Résoudre conflit rebase autosync sur ChasseBrumeProjets')).toHaveCount(0);

    expect(errors).toEqual([]);
  });

  test('Portefeuille — Bascule Afficher les archivés, Rafraîchir Drive et Scénarios PowerShell sans &&', async ({
    page,
  }) => {
    const errors = attachConsoleErrorGuard(page);
    await page.goto(`${FIXTURE_URL}#/projet/pilotage-videos-site`);

    // Vérifier Commandes PowerShell en 3 colonnes + zone unique sans && ni « autonomes »
    // et positionné sous Passages et Tickets
    const gatesSection = page.getByRole('region', { name: 'Passages et tags' });
    const ticketsSection = page.getByRole('region', { name: 'Tickets du projet' });
    const scenariosSection = page.getByRole('region', { name: 'Commandes PowerShell' });
    await expect(scenariosSection).toBeVisible();
    const gatesBox = await gatesSection.boundingBox();
    const ticketsBox = await ticketsSection.boundingBox();
    const scenariosBox = await scenariosSection.boundingBox();
    expect(scenariosBox?.y ?? 0).toBeGreaterThan(gatesBox?.y ?? 0);
    expect(scenariosBox?.y ?? 0).toBeGreaterThan(ticketsBox?.y ?? 0);
    await expect(scenariosSection.getByRole('heading', { name: 'Commandes PowerShell' })).toBeVisible();
    await expect(scenariosSection.locator('.scenario-col')).toHaveCount(3);

    const sectionText = await scenariosSection.innerText();
    expect(sectionText.toLowerCase()).not.toContain('autonome');
    expect(sectionText).not.toContain('&&');

    const valCol = scenariosSection.locator('.scenario-col--validation');
    const valButtons = valCol.getByRole('button');
    await expect(valButtons).toHaveCount(4);
    await expect(valButtons.nth(0)).toHaveText('1. Commiter & pousser dev');
    await expect(valButtons.nth(1)).toHaveText('2. Promouvoir dev → validation');
    await expect(valButtons.nth(2)).toHaveText('3. Synchro Hub & snapshot');
    await expect(valButtons.nth(3)).toHaveText('4. Lancer serveur (:5175)');
    await expect(valButtons.nth(0)).toHaveAttribute('aria-pressed', 'true');

    const preview = scenariosSection.locator('.scenario-preview');
    await expect(preview).toHaveCount(1);
    await expect(preview).toContainText('1. Commiter & pousser dev');
    await expect(preview).toContainText('$r="D:\\Antigravity\\Pilotage_Videos_site"');
    await expect(preview).toContainText('<message de commit à renseigner>');

    await valButtons.nth(3).click();
    await expect(valButtons.nth(3)).toHaveAttribute('aria-pressed', 'true');
    await expect(preview).toContainText('--port 5175 --strictPort');

    await scenariosSection.getByRole('button', { name: '1. Promouvoir validation → master + tag' }).click();
    await expect(preview).toContainText('<tag de version à renseigner, ex: v1.0>');

    await scenariosSection.getByRole('button', { name: '2. Sauvegarder (sync_code.bat)' }).click();
    await expect(preview).toContainText('sync_code.bat');
    await expect(preview).toContainText('Envoie vos commits locaux de dev sur GitHub.');

    await scenariosSection.getByRole('button', { name: '1. Annuler la dernière prod (revert)' }).click();
    await expect(preview).toContainText('git -C $r revert --no-edit');

    // Archiver le projet puis contrôler le Portefeuille
    await page.getByRole('button', { name: 'Archiver', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Désarchiver' })).toBeVisible();

    await page.goto(`${FIXTURE_URL}#/`);
    await expect(page.getByText('Pilotage_Videos_site')).toHaveCount(0);

    await page.getByLabel('Afficher les archivés').check();
    const archivedCard = page.locator('article').filter({ hasText: 'Pilotage_Videos_site' });
    await expect(archivedCard).toBeVisible();
    await expect(archivedCard.getByText('Archivé')).toBeVisible();

    await page.getByRole('button', { name: 'Rafraîchir Drive' }).click();
    await expect(page.getByText(/À jour · \d{2}:\d{2}:\d{2}/)).toBeVisible();

    expect(errors).toEqual([]);
  });

  for (const vp of VIEWPORTS) {
    test(`Responsive P3, zéro débordement et cibles >= 44px — ${vp.name} (${vp.width}x${vp.height})`, async ({
      page,
    }) => {
      const errors = attachConsoleErrorGuard(page);
      await page.setViewportSize({ width: vp.width, height: vp.height });

      for (const route of ['#/journal', '#/backlog', '#/projet/atelier-chasse-brume']) {
        await page.goto(`${FIXTURE_URL}${route}`);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

        const hasHorizontalOverflow = await page.evaluate(() => {
          return document.documentElement.scrollWidth > document.documentElement.clientWidth + 1;
        });
        expect(hasHorizontalOverflow).toBe(false);
      }

      if (vp.width === 390) {
        const scenarioStepBtn = page.locator('button.scenario-step-btn').first();
        const scenarioStepBox = await scenarioStepBtn.boundingBox();
        expect(scenarioStepBox?.height ?? 0).toBeGreaterThanOrEqual(44);

        await page.goto(`${FIXTURE_URL}#/backlog`);
        const archiveToggle = page.locator('label.backlog-archive-toggle');
        const toggleBox = await archiveToggle.boundingBox();
        expect(toggleBox?.height ?? 0).toBeGreaterThanOrEqual(44);

        const titleBtn = page.locator('button.ticket-title-btn').first();
        const titleBox = await titleBtn.boundingBox();
        expect(titleBox?.height ?? 0).toBeGreaterThanOrEqual(44);
      }

      expect(errors).toEqual([]);
    });
  }
});
