import { test, expect } from '@playwright/test';

test('requires all safety confirmations before continuing past the welcome screen', async ({ page }) => {
  await page.goto('/');
  const continueButton = page.getByRole('button', { name: 'Continue to camera setup' });
  await expect(continueButton).toBeDisabled();

  const checkboxes = page.getByRole('checkbox');
  const count = await checkboxes.count();
  for (let i = 0; i < count; i++) {
    await checkboxes.nth(i).check();
  }

  await expect(continueButton).toBeEnabled();
  await continueButton.click();
  await expect(page).toHaveURL(/\/camera-setup$/);
});
