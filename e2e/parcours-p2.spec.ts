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

test.describe('Pilotage Git — Phase P2 (Mode Fixture isolé)', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      window.localStorage.clear();
    });
  });

  test('Parcours 3 — Backlog Kanban : ajout rapide, Side-Peek, liaison branche/commit et persistance', async ({
    page,
  }) => {
    const errors = attachConsoleErrorGuard(page);
    await page.goto(`${FIXTURE_URL}#/backlog`);

    await expect(page.getByRole('heading', { level: 1, name: /Backlog/i })).toBeVisible();

    const columnTitles = await page.locator('.kanban-col .kanban-col-head > span:first-child').allInnerTexts();
    expect(columnTitles).toEqual(['À faire', 'En attente', 'En cours', 'En validation', 'Terminé']);

    const todoCol = page.getByRole('region', { name: 'Colonne À faire' });
    await todoCol.getByRole('button', { name: /\+ Ajouter un ticket/i }).click();
    await todoCol.getByLabel(/Titre du nouveau ticket/i).fill('Ticket E2E P2 Kanban');
    await todoCol.getByLabel(/Projet du nouveau ticket/i).selectOption('atelier-chasse-brume');
    await todoCol.getByRole('button', { name: 'Ajouter', exact: true }).click();

    await expect(todoCol.getByText('Ticket E2E P2 Kanban')).toBeVisible();

    // Réordonnancement intra-colonne (Monter en tête de colonne) + persistance après rechargement
    const createdCard = todoCol.locator('article').filter({ hasText: 'Ticket E2E P2 Kanban' });
    await createdCard.getByRole('button', { name: /^Monter / }).click();
    await createdCard.getByRole('button', { name: /^Monter / }).click();
    await expect(todoCol.locator('article').first()).toContainText('Ticket E2E P2 Kanban');

    await page.reload();
    const todoAfterReload = page.getByRole('region', { name: 'Colonne À faire' });
    await expect(todoAfterReload.locator('article').first()).toContainText('Ticket E2E P2 Kanban');

    // Déplacement vers En attente + persistance, puis liaison dans Side-Peek vers En validation
    await todoAfterReload
      .locator('article')
      .first()
      .getByLabel(/Déplacer .* vers une colonne/)
      .selectOption('en_attente');
    const waitingCol = page.getByRole('region', { name: 'Colonne En attente' });
    await expect(waitingCol.getByText('Ticket E2E P2 Kanban')).toBeVisible();

    await waitingCol.getByRole('button', { name: 'Ticket E2E P2 Kanban' }).click();
    const drawer = page.getByRole('dialog');
    await expect(drawer).toBeVisible();

    await drawer.getByLabel(/Branche liée/i).selectOption('validation');
    await drawer.getByLabel(/Commit lié/i).selectOption('a3f89e2');
    await drawer.getByLabel(/Statut/i).selectOption('en_validation');
    await drawer.getByRole('button', { name: 'Enregistrer' }).click();
    await expect(drawer).toBeHidden();

    const valCol = page.getByRole('region', { name: 'Colonne En validation' });
    const movedCard = valCol.locator('article').filter({ hasText: 'Ticket E2E P2 Kanban' });
    await expect(movedCard).toBeVisible();
    await expect(movedCard.getByText(/validation @ a3f89e2/)).toBeVisible();

    await page.reload();
    await expect(page.getByRole('region', { name: 'Colonne En validation' }).getByText('Ticket E2E P2 Kanban')).toBeVisible();

    expect(errors).toEqual([]);
  });

  test('Fiche Projet — tripartition, comparaison branches, consignation passage visible dans BranchDrawer et vue mono-branche', async ({
    page,
  }) => {
    const errors = attachConsoleErrorGuard(page);
    await page.goto(`${FIXTURE_URL}#/projet/atelier-chasse-brume`);

    const summary = page.getByRole('region', { name: 'Synthèse du dépôt' });
    await expect(page.getByRole('heading', { level: 1, name: 'Atelier_Chasse_Brume_site' })).toBeVisible();
    await expect(summary.getByRole('button', { name: /Copier sync_code\.bat/i })).toHaveCount(0);
    await expect(summary.getByText('D:\\Antigravity\\Atelier_Chasse_Brume_site')).toBeVisible();
    await expect(summary.getByText('D:\\Antigravity_Hub\\Le_Chasse_Brume\\Projets\\Chasse Brume - Atelier')).toBeVisible();
    await expect(summary.getByText('H:\\Mon Drive\\IA\\Le Chasse Brume\\Atelier_Drive\\Données')).toBeVisible();

    await expect(page.getByText(/Recette \(validation\)/i)).toBeVisible();
    await expect(page.getByText(/Déployé \(master\)/i)).toBeVisible();
    await expect(page.getByText(/Tag v0\.1/i)).toBeVisible();

    // Dépliage au clic d'un message de commit dans BranchColumn
    const commitExpandBtn = page.locator('article.branch-col-card button.expandable-text').first();
    await expect(commitExpandBtn).toHaveAttribute('aria-expanded', 'false');
    await commitExpandBtn.click();
    await expect(commitExpandBtn).toHaveAttribute('aria-expanded', 'true');

    await page.getByRole('button', { name: 'Consigner un passage' }).first().click();
    const modal = page.getByRole('dialog');
    await expect(modal).toBeVisible();
    await modal.getByLabel(/Phase/i).fill('P2');
    await modal.getByLabel(/Verdict/i).selectOption('NO-GO');
    await modal.getByLabel(/Notes/i).fill('Passage E2E consigné en P2');
    await modal.getByRole('button', { name: 'Enregistrer le passage' }).click();
    await expect(modal).toBeHidden();

    await expect(page.getByText('Passage E2E consigné en P2')).toBeVisible();

    // Vérifier visibilité immédiate dans BranchDrawer depuis le Portefeuille
    await page.goto(`${FIXTURE_URL}#/`);
    const atelierCard = page.locator('article').filter({ hasText: 'Atelier_Chasse_Brume_site' }).first();
    await atelierCard.getByRole('button', { name: /validation/i }).first().click();
    const drawer = page.getByRole('dialog');
    await expect(drawer.getByText('Passage E2E consigné en P2')).toBeVisible();
    await page.keyboard.press('Escape');

    // Vue dédiée mono-branche (zéro faux rail dev -> validation -> master)
    await page.goto(`${FIXTURE_URL}#/projet/gemini-config`);
    await expect(page.getByRole('heading', { level: 1, name: 'GeminiConfig' })).toBeVisible();
    await expect(page.getByText(/Branche unique/i)).toBeVisible();
    await expect(page.getByText(/Lot en recette/i)).toHaveCount(0);

    expect(errors).toEqual([]);
  });

  test('+ Projet — validation stricte bloque "toto" dans le chemin du dépôt Git', async ({ page }) => {
    const errors = attachConsoleErrorGuard(page);
    await page.goto(FIXTURE_URL);

    await page.getByRole('button', { name: /^\+?\s*Projet$/i }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel(/Nom du projet/i).fill('Projet_Chemin_Invalide');
    await dialog.getByLabel(/Code \(dépôt Git\)/i).fill('toto');
    await dialog.getByRole('button', { name: 'Enregistrer' }).click();

    await expect(dialog.getByText(/chemin Windows valide/i)).toBeVisible();
    await expect(dialog).toBeVisible();

    expect(errors).toEqual([]);
  });

  for (const vp of VIEWPORTS) {
    test(`Responsive P2 & 0 débordement — ${vp.name} (${vp.width}x${vp.height})`, async ({ page }) => {
      const errors = attachConsoleErrorGuard(page);
      await page.setViewportSize({ width: vp.width, height: vp.height });

      for (const route of ['#/projet/atelier-chasse-brume', '#/backlog']) {
        await page.goto(`${FIXTURE_URL}${route}`);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

        const hasHorizontalOverflow = await page.evaluate(() => {
          return document.documentElement.scrollWidth > document.documentElement.clientWidth + 1;
        });
        expect(hasHorizontalOverflow).toBe(false);
      }

      if (vp.width === 390) {
        const tabs = page.getByRole('tablist', { name: 'Colonnes du Backlog' }).getByRole('tab');
        await expect(tabs).toHaveCount(5);
        await expect(tabs.nth(1)).toContainText('En attente');
        const waitingTabBox = await tabs.nth(1).boundingBox();
        expect(waitingTabBox?.height ?? 0).toBeGreaterThanOrEqual(44);
        await tabs.nth(1).click();
        await expect(tabs.nth(1)).toHaveAttribute('aria-selected', 'true');
        await tabs.nth(0).click();

        const upBtn = page.locator('article.ticket-card button.icon-btn').first();
        const upBox = await upBtn.boundingBox();
        expect(upBox?.height ?? 0).toBeGreaterThanOrEqual(44);
        expect(upBox?.width ?? 0).toBeGreaterThanOrEqual(44);

        await page.getByRole('button', { name: /Rechercher/i }).click();
        const cmdInput = page.locator('.cmdk-input');
        await expect(cmdInput).toBeVisible();
        const box = await cmdInput.boundingBox();
        expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
        await page.keyboard.press('Escape');
      }

      expect(errors).toEqual([]);
    });
  }
});
