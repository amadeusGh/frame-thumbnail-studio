import { expect, test } from '@playwright/test';

test('edits text inline, toggles overlays and uses undo actions', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.app')).toBeVisible();
  await expect(page.locator('.boot-overlay')).toHaveCount(0, { timeout: 15_000 });

  await page.locator('.add-row .add-btn').first().click();
  await expect(page.locator('.layer-row')).toHaveCount(1);

  // Inline editing directly on the canvas.
  await page.locator('.text-layer').first().dblclick();
  const editor = page.locator('.canvas-text-editor');
  await expect(editor).toBeVisible();
  await editor.fill('HELLO WORLD');
  await page.keyboard.press('Escape');
  await expect(page.locator('.text-inner')).toContainText('HELLO WORLD');

  // Hotkeys dialog opens with ? and closes with Escape.
  await page.keyboard.press('Shift+/');
  await expect(page.locator('.hotkeys-dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.hotkeys-dialog')).toHaveCount(0);

  // Canvas overlays are available and stay out of export (class lives outside the canvas clip).
  await page.getByTitle('Toggle grid').click();
  await expect(page.locator('.overlay-grid')).toBeVisible();
  await page.getByTitle('Toggle rule of thirds').click();
  await expect(page.locator('.overlay-thirds')).toBeVisible();

  await page.waitForTimeout(700);
  await page.locator('.layer-main').first().click();
  await page.keyboard.press('Control+d');
  await expect(page.locator('.layer-row')).toHaveCount(2);

  // Duplicating text moves focus to the inspector text field; refocus the layer list.
  await page.waitForTimeout(700);
  await page.locator('.layer-main').first().click();
  await page.keyboard.press('Delete');
  await expect(page.locator('.toast-action')).toBeVisible();
  await page.locator('.toast-action').click();
  await expect(page.locator('.layer-row')).toHaveCount(2);
});

test('selects and duplicates layers from the layer panel', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.boot-overlay')).toHaveCount(0, { timeout: 15_000 });

  await page.locator('.add-row .add-btn').first().click();
  await page.waitForTimeout(650);
  await page.locator('.add-row .add-btn').first().click();
  await page.waitForTimeout(650);

  await page.locator('.layer-main').first().click();
  await expect(page.locator('.layer-row.selected')).toHaveCount(1);

  await page.keyboard.press('Control+c');
  await page.keyboard.press('Control+v');
  await expect(page.locator('.layer-row')).toHaveCount(3);
  await expect(page.locator('.toast')).toContainText('pasted');
});

test('saves, renames, duplicates, opens and deletes projects', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.boot-overlay')).toHaveCount(0, { timeout: 15_000 });

  await page.locator('.add-row .add-btn').first().click();
  await expect(page.locator('.layer-row')).toHaveCount(1);

  await page.getByRole('button', { name: 'Projects', exact: true }).click();
  const projectsDialog = page.getByRole('dialog', { name: 'Projects and backups' });
  await expect(projectsDialog).toBeVisible();
  await expect(projectsDialog.locator('.project-empty')).toContainText('No saved projects yet');

  await page.getByLabel('Project name').fill('Launch cover');
  await projectsDialog.getByRole('button', { name: 'Save project' }).click();
  await expect(projectsDialog.locator('.project-card')).toHaveCount(1);
  await expect(projectsDialog.locator('.project-name')).toHaveText('Launch cover');
  await expect(projectsDialog.locator('.project-meta').first()).toContainText('1 layer');

  await projectsDialog.locator('.project-name').click();
  await page.getByRole('textbox', { name: 'Rename Launch cover' }).fill('Launch cover v2');
  await page.getByRole('button', { name: 'Save name' }).click();
  await expect(projectsDialog.locator('.project-name')).toHaveText('Launch cover v2');

  await page.getByRole('button', { name: 'Duplicate Launch cover v2' }).click();
  await expect(projectsDialog.locator('.project-card')).toHaveCount(2);
  await expect(projectsDialog.locator('.project-name').first()).toHaveText('Launch cover v2 copy');

  await page.getByRole('button', { name: 'Delete Launch cover v2 copy' }).click();
  await page.getByRole('button', { name: 'Confirm delete Launch cover v2 copy' }).click();
  await expect(projectsDialog.locator('.project-card')).toHaveCount(1);

  // Opening a project replaces a non-empty composition only after confirmation.
  await page.getByRole('button', { name: 'Open Launch cover v2' }).click();
  const confirm = page.getByRole('dialog', { name: 'Open “Launch cover v2”?' });
  await expect(confirm).toBeVisible();
  await confirm.getByRole('button', { name: 'Open project' }).click();
  await expect(page.locator('.boot-overlay')).toHaveCount(0);
  await expect(page.locator('.layer-row')).toHaveCount(1);
  await expect(page.locator('.toast')).toContainText('Opened “Launch cover v2”');
  await expect(projectsDialog).toHaveCount(0);
});

test('restores the autosave backup from before a project was opened', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.boot-overlay')).toHaveCount(0, { timeout: 15_000 });

  await page.locator('.add-row .add-btn').first().click();
  await expect(page.locator('.layer-row')).toHaveCount(1);

  await page.getByRole('button', { name: 'Projects', exact: true }).click();
  await page.getByLabel('Project name').fill('One layer');
  await page
    .getByRole('dialog', { name: 'Projects and backups' })
    .getByRole('button', { name: 'Save project' })
    .click();
  await expect(page.locator('.project-card')).toHaveCount(1);
  await page.getByRole('button', { name: 'Close' }).click();

  await page.locator('.add-row .add-btn').first().click();
  await expect(page.locator('.layer-row')).toHaveCount(2);

  await page.getByRole('button', { name: 'Projects', exact: true }).click();
  await page.getByRole('button', { name: 'Open One layer' }).click();
  await page
    .getByRole('dialog', { name: 'Open “One layer”?' })
    .getByRole('button', { name: 'Open project' })
    .click();
  await expect(page.locator('.layer-row')).toHaveCount(1);

  await page.getByRole('button', { name: 'Projects', exact: true }).click();
  const recovery = page.locator('.project-recovery');
  await expect(recovery).toContainText('Previous version from');
  await recovery.getByRole('button', { name: 'Restore previous' }).click();
  await page
    .getByRole('dialog', { name: 'Restore the previous version?' })
    .getByRole('button', { name: 'Restore version' })
    .click();
  await expect(page.locator('.layer-row')).toHaveCount(2);
  await expect(page.locator('.toast')).toContainText('Previous version restored');
});

test('exports with a custom name, real selection size and a JPG background', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.boot-overlay')).toHaveCount(0, { timeout: 15_000 });

  await page.locator('.add-row .add-btn').first().click();
  await page.locator('.layer-main').first().click();
  await page.getByTitle('Export PNG, JPG or WebP').click();
  const dialog = page.getByRole('dialog', { name: 'Export image' });
  await expect(dialog).toBeVisible();

  await page.getByLabel('File name').fill('my launch cover');
  await expect(dialog).toContainText('Downloads as my launch cover.png');

  await dialog.locator('.scope-card').filter({ hasText: 'Selection' }).click();
  await expect(dialog.locator('.scope-card.active')).toContainText('1 layer · 940 × 220');
  await dialog.locator('.segmented button').filter({ hasText: '2×' }).click();
  await expect(dialog.locator('.scope-card.active')).toContainText('1880 × 440');
  await expect(dialog.locator('.export-summary')).toContainText('PNG · 1880 × 440');
  await expect(dialog.getByRole('button', { name: 'Copy selection' })).toBeEnabled();

  await dialog.locator('.format-card').filter({ hasText: 'JPG' }).click();
  await expect(dialog.locator('.export-summary')).toContainText('JPG · 1880 × 440');
  await expect(dialog).toContainText('JPG background');
  await dialog.locator('.segmented button').filter({ hasText: 'Custom' }).click();
  await expect(dialog.getByLabel('Custom color', { exact: true })).toBeVisible();
  await expect(dialog).toContainText('my launch cover.jpg');

  const downloadPromise = page.waitForEvent('download');
  await dialog.getByRole('button', { name: 'Export', exact: true }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('my launch cover.jpg');
  await expect(dialog).toHaveCount(0);
});
