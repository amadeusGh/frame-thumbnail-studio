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
