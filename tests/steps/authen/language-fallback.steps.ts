import { When, Then } from '../../fixtures';
import { expect } from '@playwright/test';

// =============================================================================
// J20-TC09 — Language fallback (unsupported language code in URL)
// =============================================================================

When('I navigate directly to path {string}', async ({ page, shContext }, path: string) => {
    const activePage = shContext.currentPage || page;
    await activePage.goto(path);
    await activePage.waitForLoadState('networkidle');
});

Then('the URL should be corrected to use {string}', async ({ page, shContext }, urlPart: string) => {
    const activePage = shContext.currentPage || page;
    expect(activePage.url(), `URL should contain "${urlPart}" after navigating to War Room`).toContain(urlPart);
});

Then('I should not see raw translation keys on the page', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;
    const bodyText = await activePage.locator('body').innerText();
    // Raw i18n keys look like "pages.Dashboard", "common.error", etc. (namespace.key pattern)
    const rawKeyPattern = /\b(pages|common|auth|errors|buttons|labels|messages)\.[a-zA-Z.]+/;
    const match = bodyText.match(rawKeyPattern);
    expect(match, `Raw translation keys should not be visible on the page. Found: "${match?.[0]}"`).toBeNull();
});
