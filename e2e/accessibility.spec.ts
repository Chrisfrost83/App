import { test, expect } from '@playwright/test';

test('provides a skip-to-content link and a focusable main landmark', async ({ page }) => {
  await page.goto('/');
  const skipLink = page.getByRole('link', { name: 'Skip to main content' });
  await expect(skipLink).toBeAttached();
  await expect(page.locator('#main-content')).toBeAttached();
});

test('shows a progress indicator with the current step marked', async ({ page }) => {
  await page.goto('/');
  const progress = page.getByRole('list', { name: 'Progress' });
  await expect(progress).toBeVisible();
  await expect(page.locator('[aria-current="step"]')).toHaveText('Welcome');
});

test('camera setup exposes a back link to the welcome screen', async ({ page }) => {
  await page.goto('/camera-setup');
  const back = page.getByRole('link', { name: /Back to welcome/ });
  await expect(back).toBeVisible();
  await back.click();
  await expect(page).toHaveURL(/\/$/);
});

test('shows the persistent prototype disclaimer on every screen, not only the welcome page', async ({ page }) => {
  const disclaimer = (p: typeof page) => p.getByRole('note', { name: 'Prototype disclaimer' });

  await page.goto('/');
  await expect(disclaimer(page)).toContainText('Technical prototype for private testing only');

  await page.goto('/camera-setup');
  await expect(disclaimer(page)).toContainText('Not a medical device');

  await page.goto('/debug');
  await expect(disclaimer(page)).toBeVisible();
});
