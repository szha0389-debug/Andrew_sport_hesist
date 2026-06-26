import { Then } from '../../fixtures';
import { expect } from '@playwright/test';

// =============================================================================
// VERIFICATION - VISIBILITY
// =============================================================================

Then('I should see {string}', async ({ page, shContext }, text: string) => {
    // Verify element/text is visible
    const activePage = shContext.currentPage || page;
    const textRegex = new RegExp(text, 'i');
    await expect(activePage.getByText(textRegex).first(), `Text "${text}" should be visible on the page`).toBeVisible({ timeout: 15000 });
});

Then('I should not see {string}', async ({ page, shContext }, text: string) => {
    // Verify element/text is NOT visible
    const activePage = shContext.currentPage || page;
    const textRegex = new RegExp(text, 'i');
    await expect(activePage.getByText(textRegex).first(), `Text "${text}" should NOT be visible on the page`).not.toBeVisible();
});

Then('I should see button {string}', async ({ page, shContext }, buttonText: string) => {
    const activePage = shContext.currentPage || page;
    const buttonRegex = new RegExp(buttonText, 'i');
    const button = activePage.locator('button').filter({ hasText: buttonRegex });
    await expect(button.first(), `Button with text "${buttonText}" should be visible`).toBeVisible({ timeout: 15000 });
});

Then('I should not see button {string}', async ({ page, shContext }, buttonText: string) => {
    const activePage = shContext.currentPage || page;
    const buttonRegex = new RegExp(buttonText, 'i');
    const button = activePage.locator('button').filter({ hasText: buttonRegex });
    await expect(button.first(), `Button with text "${buttonText}" should NOT be visible`).not.toBeVisible({ timeout: 15000 });
});

Then('I should see the error message {string}', async ({ page, shContext }, errorMessage: string) => {
    const activePage = shContext.currentPage || page;
    const errorElement = activePage.getByText(errorMessage, { exact: false }).first();
    await expect(errorElement, `Error message "${errorMessage}" should be visible`).toBeVisible({ timeout: 5000 });
});

// =============================================================================
// VERIFICATION - ELEMENT STATE
// =============================================================================

Then('{string} should be visible', async ({ page, shContext }, elementText: string) => {
    // Verify specific element is visible
    const activePage = shContext.currentPage || page;
    const textRegex = new RegExp(elementText, 'i');
    await expect(activePage.getByText(textRegex).first(), `Element with text "${elementText}" should be visible`).toBeVisible();
});

Then('{string} should be disabled', async ({ page, shContext }, elementText: string) => {
    // Verify element is disabled
    const activePage = shContext.currentPage || page;
    const textRegex = new RegExp(elementText, 'i');
    const element = activePage.getByRole('button', { name: textRegex }).or(activePage.getByRole('textbox', { name: textRegex })).first();
    await expect(element, `Element with text "${elementText}" should be disabled`).toBeDisabled();
});

Then('{string} should be enabled', async ({ page, shContext }, elementText: string) => {
    // Verify element is enabled
    const activePage = shContext.currentPage || page;
    const textRegex = new RegExp(elementText, 'i');
    const element = activePage.getByRole('button', { name: textRegex }).or(activePage.getByRole('textbox', { name: textRegex })).first();
    await expect(element, `Element with text "${elementText}" should be enabled`).toBeEnabled();
});

// =============================================================================
// VERIFICATION - URL
// =============================================================================

Then('I should be on {string}', async ({ page, shContext }, pageNameOrUrl: string) => {
    // Verify current page/URL
    const activePage = shContext.currentPage || page;
    const pageRoutes: { [key: string]: string } = {
        'Sign In': '/sign-in',
        'Sign Up': '/sign-up',
        'Forgot Password': '/forgot-password',
        'War Room': '/war-room',
        'Home': '/',
        'Dashboard': '/dashboard'
    };

    const expectedUrl = pageRoutes[pageNameOrUrl] || pageNameOrUrl;

    // Wait for navigation if needed
    await activePage.waitForLoadState('domcontentloaded');

    const currentUrl = activePage.url();
    expect(currentUrl, `Current URL should contain "${expectedUrl}"`).toContain(expectedUrl);
});

Then('URL should contain {string}', async ({ page, shContext }, urlPart: string) => {
    // Verify URL contains specific string
    const activePage = shContext.currentPage || page;
    const currentUrl = activePage.url();
    expect(currentUrl, `Current URL should contain "${urlPart}"`).toContain(urlPart);
});

// =============================================================================
// VERIFICATION - POPUPS & MODALS
// =============================================================================

Then('I should see success popup', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;
    const swalPopup = activePage.locator('.swal2-container');
    await expect(swalPopup, 'Success popup container should be visible').toBeVisible({ timeout: 10000 });
    await expect(swalPopup.locator('.font-bebas'), 'Success popup should display "Success!" title').toHaveText(/Success!/i);
});
