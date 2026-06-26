import { test, expect } from '@playwright/test';

test('open Sports Heist staging member website', async ({ page }) => {
  test.setTimeout(60000);

  await page.goto('https://stg.sport-heist.thedigitalba.com.au/', {
    waitUntil: 'domcontentloaded',
    timeout: 60000,
  });

  await expect(page).toHaveURL(/stg\.sport-heist/);
});

test('open Sports Heist staging admin website', async ({ page }) => {
  test.setTimeout(60000);

  await page.goto('https://stg.sport-heist-admin.thedigitalba.com.au/', {
    waitUntil: 'domcontentloaded',
    timeout: 60000,
  });

  await expect(page).toHaveURL(/stg\.sport-heist-admin/);
});