import { test, expect } from '@playwright/test';

test('requests camera permission, attaches the stream, and loads the real MediaPipe Pose Landmarker model', async ({ page }) => {
  await page.goto('/camera-setup');

  await expect(page.getByText(/Loading…|Loaded|Failed to load/)).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText(/Loaded \((GPU|CPU) delegate\)/)).toBeVisible({ timeout: 30_000 });

  // Regression check: the <video> element only mounts once camera.status === 'ready',
  // so the stream must be (re-)attached at mount time, not only inside start().
  // See useCamera.attachVideoElement.
  await expect
    .poll(async () => page.evaluate(() => !!document.querySelector('video')?.srcObject), { timeout: 10_000 })
    .toBe(true);

  // Continue is disabled until tracking is confirmed stable.
  await expect(page.getByRole('button', { name: /Waiting for stable tracking/ })).toBeVisible();
});
