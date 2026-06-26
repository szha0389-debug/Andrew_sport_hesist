import { expect } from '@playwright/test';
import { Then, When } from '../../fixtures';

async function waitForModalToHide(activePage: any, modal: any, timeout = 5000) {
    const deadline = Date.now() + timeout;

    while (Date.now() < deadline) {
        if (await modal.count() === 0) {
            return;
        }

        await activePage.waitForTimeout(100);
    }
}

// =============================================================================
// CLICK ACTIONS
// =============================================================================

When('I click {string}', async ({ page, shContext }, text: string) => {
    // Generic click - works for buttons, links, or any clickable element
    const activePage = shContext.currentPage || page;

    // Filter for visible elements to avoid hidden metadata/menu items
    const textRegex = new RegExp(text, 'i');

    // First try to find an interactive element containing the text
    let locator = activePage.locator('button, a, label, [role="tab"], [role="radio"]').filter({ hasText: textRegex }).filter({ visible: true }).first();

    // If not found, fall back to any element with the exact matching text (case-insensitive) to capture divs
    if (await locator.count() === 0) {
        locator = activePage.getByText(textRegex, { exact: true }).filter({ visible: true }).first();
        if (await locator.count() === 0) {
            locator = activePage.getByText(textRegex).filter({ visible: true }).first();
        }
    }

    // Ensure it's attached and stable before clicking
    await locator.waitFor({ state: 'visible', timeout: 15000 });
    await locator.scrollIntoViewIfNeeded();

    // Use force: true to ensure click reaches the element even if overlapped or hit-test fails in SPAs
    // This is especially helpful for Ant Design tabs/radio buttons/divs acting as buttons
    try {
        await locator.click({ force: true, timeout: 5000 });
    } catch (error) {
        // Fallback to JS click if Playwright complains about viewport or being intercepted
        await activePage.waitForTimeout(500); // small delay after scroll
        await locator.evaluate((node: HTMLElement) => node.click());
    }
});

When('I click button {string}', async ({ page, shContext, context }, buttonText: string) => {
    // Priority: 1. Manual override, 2. Latest opened page, 3. Default page
    const pages = context.pages();
    const activePage = shContext.currentPage || (pages.length > 0 ? pages[pages.length - 1] : page);
    const textRegex = new RegExp(buttonText, 'i');
    let locator = activePage.getByRole('button', { name: textRegex }).filter({ visible: true }).first();
    try {
        await locator.waitFor({ state: 'visible', timeout: 15000 });
        await locator.scrollIntoViewIfNeeded();
        await locator.click({ force: true });
    } catch (e) {
        // Fallback: try to find any button with matching text
        const fallback = activePage.locator('button').filter({ hasText: textRegex }).filter({ visible: true }).first();
        if (await fallback.count() > 0) {
            await fallback.scrollIntoViewIfNeeded();
            await fallback.click({ force: true });
        } else {
            throw e;
        }
    }
});

When('I click the {string} button in the modal', async ({ page, shContext }, buttonText: string) => {
    const activePage = shContext.currentPage || page;
    // Broaden modal locator to include standard AntD, SweetAlert, and custom project modals (supporting Tailwind '!' prefix)
    const modal = activePage.locator('.ant-modal-content, .swal2-container, .modal-content, [role="dialog"], [class*="bg-purple-1000"]').filter({ visible: true }).last();

    // Find button inside the modal. Use exact match for the name to avoid "Delete" matching "Delete Room"
    const button = modal.getByRole('button', { name: new RegExp(`^${buttonText}$`, 'i') })
        .or(modal.locator('button, a, [role="button"]').filter({ hasText: new RegExp(`^${buttonText}$`, 'i') }))
        .first();

    await button.waitFor({ state: 'visible', timeout: 10000 });
    await button.click({ force: true });

    if (/^cancel$/i.test(buttonText)) {
        await waitForModalToHide(activePage, modal, 5000);
    }
});

When('I click link {string}', async ({ page, shContext }, linkText: string) => {
    // Specific link click
    const activePage = shContext.currentPage || page;
    const textRegex = new RegExp(linkText, 'i');
    const locator = activePage.getByRole('link', { name: textRegex }).filter({ visible: true }).first();

    await locator.waitFor({ state: 'visible', timeout: 15000 });
    await locator.click();
});

// =============================================================================
// FORM INPUT
// =============================================================================

When('I fill {string} with {string}', async ({ page, shContext }, field: string, value: string) => {
    // Fill input field
    const activePage = shContext.currentPage || page;
    let input = activePage.locator(`label:has-text("${field}") >> input, label:has-text("${field}") >> textarea`).first();

    // Try alternative selectors if not found
    if (await input.count() === 0) {
        input = activePage.locator(`input[placeholder*="${field}"], input[name="${field}"], textarea[placeholder*="${field}"], textarea[name="${field}"]`).first();
    }

    // Fallback: search by aria-label
    if (await input.count() === 0) {
        input = activePage.locator(`input[aria-label*="${field}"], textarea[aria-label*="${field}"]`).first();
    }

    await input.fill(value);
});

When('I clear {string}', async ({ page, shContext }, field: string) => {
    // Clear input field
    const activePage = shContext.currentPage || page;
    let input = activePage.locator(`label:has-text("${field}") >> input, label:has-text("${field}") >> textarea`).first();

    if (await input.count() === 0) {
        input = activePage.locator(`input[placeholder*="${field}"], input[name="${field}"], textarea[placeholder*="${field}"], textarea[name="${field}"]`).first();
    }

    await input.clear();
});

When('I check {string}', async ({ page, shContext }, checkboxLabel: string) => {
    // Check checkbox by label text
    const activePage = shContext.currentPage || page;
    const checkbox = activePage.locator(`label:has-text("${checkboxLabel}") >> input[type="checkbox"], input[type="checkbox"][aria-label*="${checkboxLabel}"]`).first();
    await checkbox.check();
});

When('I uncheck {string}', async ({ page, shContext }, checkboxLabel: string) => {
    // Uncheck checkbox
    const activePage = shContext.currentPage || page;
    const checkbox = activePage.locator(`label:has-text("${checkboxLabel}") >> input[type="checkbox"], input[type="checkbox"][aria-label*="${checkboxLabel}"]`).first();
    await checkbox.uncheck();
});

When('I select {string} from {string}', async ({ page, shContext }, option: string, dropdown: string) => {
    // Select option from dropdown
    const activePage = shContext.currentPage || page;
    const select = activePage.locator(`label:has-text("${dropdown}") >> select, select[aria-label*="${dropdown}"], select[name="${dropdown}"]`).first();
    await select.selectOption({ label: option });
});

// =============================================================================
// KEYBOARD ACTIONS
// =============================================================================

When('I press {string}', async ({ page, shContext }, key: string) => {
    // Press keyboard key
    const activePage = shContext.currentPage || page;
    await activePage.keyboard.press(key);
});

When('I press Enter', async ({ page, shContext }) => {
    // Shorthand for pressing Enter key
    const activePage = shContext.currentPage || page;
    await activePage.keyboard.press('Enter');
});

// =============================================================================
// WAIT ACTIONS
// =============================================================================


When('I wait {int} minutes', async ({ page, shContext }, minutes: number) => {
    // Wait for the specified time + a small buffer (5s) for UI refresh
    const activePage = shContext.currentPage || page;
    await activePage.waitForTimeout((minutes * 60 * 1000) + 5000);
});

When('I wait for {string}', async ({ page, shContext }, elementText: string) => {
    // Wait for element to be visible
    const activePage = shContext.currentPage || page;
    const textRegex = new RegExp(elementText, 'i');
    await activePage.getByText(textRegex).first().waitFor({ state: 'visible', timeout: 30000 });
});

When('I wait for page load', async ({ page, shContext }) => {
    // Wait for page to fully load
    const activePage = shContext.currentPage || page;
    await activePage.waitForLoadState('networkidle');
});

Then('I should see the message {string}', async ({ page, shContext }, messageText: string) => {
    const activePage = shContext.currentPage || page;
    const textRegex = new RegExp(messageText, 'i');
    const messageLocator = activePage.getByText(textRegex).filter({ visible: true }).first();
    await expect(messageLocator).toBeVisible({ timeout: 15000 });
});

Then('I should see the action success toast {string}', async ({ page, shContext }, action: string) => {
    const activePage = shContext.currentPage || page;

    // Wait for the specific Ant Design notification toast to appear
    const toast = activePage.locator('.ant-notification-notice-success').first();
    await toast.waitFor({ state: 'visible', timeout: 15000 });

    // Verify the base message with a regex that handles smart quotes
    await expect(toast).toContainText(/You.ve Actioned the proposal/i);

    // Verify it contains the specific action status (e.g. RULED OUT or PUBLISHED)
    const actionRegex = new RegExp(`Action:\\s*${action}`, 'i');
    await expect(toast).toContainText(actionRegex);
});

Then('I should see the become a member modal', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;
    const becomeMemberModal = activePage.getByText('Become a member to proceed', { exact: true }).first();
    await expect(becomeMemberModal).toBeVisible({ timeout: 15000 });
});

// =============================================================================
// DRAWER / POPUP ACTIONS
// =============================================================================

When('I close the drawer', async ({ page, shContext }) => {
    // Close drawer by clicking close button or pressing Escape
    const activePage = shContext.currentPage || page;

    // Ant Design Drawer close button usually has .ant-drawer-close class or aria-label="Close"
    // Also support custom registration drawer back icon (.header svg.cursor-pointer)
    const closeButton = activePage.locator('button[aria-label="Close"], button.ant-drawer-close, .ant-drawer-close, .header svg.cursor-pointer').filter({ visible: true }).first();

    if (await closeButton.isVisible()) {
        await closeButton.click();
    } else {
        // Fallback to pressing Escape
        console.log('Close button not found, pressing Escape');
        await activePage.keyboard.press('Escape');
    }
});
