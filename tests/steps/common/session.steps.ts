import { Given, When } from '../../fixtures';
import { SignInPage } from '../../pages/authen/SignInPage';
import { getTestAccount } from '../../test-accounts';

// =============================================================================
// MISC ACTIONS
// =============================================================================

When('I log out', async ({ page, shContext }) => {
    // Generic logout action
    const activePage = shContext.currentPage || page;

    // 1. Try to open the profile dropdown first if we suspect it's hidden
    // User provided HTML shows .ant-dropdown-trigger wrapping the .profile-layout
    const profileAvatar = activePage.locator('.ant-dropdown-trigger, .profile-layout, .avatar-container').first();

    if (await profileAvatar.isVisible()) {
        await profileAvatar.click();
        // Wait for dropdown animation/render
        await activePage.waitForTimeout(500);
    }

    // 2. Click Logout
    // Ant Design dropdown items are usually in li.ant-dropdown-menu-item or similar
    const logoutSelectors = [
        'li:has-text("Logout")',
        'li:has-text("Log out")',
        'li[role="menuitem"]:has-text("Logout")',
        'button:has-text("Logout")',
        'button:has-text("Log out")',
        'a:has-text("Logout")',
        'a:has-text("Log out")',
        '[aria-label*="Logout"]',
        '[aria-label*="Log out"]'
    ];

    let clicked = false;
    for (const selector of logoutSelectors) {
        // We look for visible ones now that dropdown might be open
        const element = activePage.locator(selector).filter({ visible: true });
        if (await element.count() > 0) {
            try {
                await element.first().click({ force: true, timeout: 5000 });
                clicked = true;
                break;
            } catch (e) {
                console.log(`Failed to click selector ${selector}:`, e);
            }
        }
    }

    if (!clicked) {
        console.log('Warning: Could not find a visible Logout button/link');
    }

    // Wait for redirect to login page (optional)
    await activePage.waitForURL('**/login', { timeout: 5000 }).catch(() => {
        // Ignore if URL doesn't change to login
    });
});

Given('I am logged in as fan {string}', async ({ page, shContext }, accountId: string) => {
    const account = getTestAccount(accountId);
    const signInPage = new SignInPage(page);

    await signInPage.gotoSignIn();
    await signInPage.emailInput.fill(account.email);
    await signInPage.passwordInput.fill(account.password);
    await signInPage.rememberMeCheckbox.check();
    await signInPage.checkConsent();
    await signInPage.loginButton.click();
    await page.waitForURL(/.*(war-room|\/en\/?$)/, { timeout: 60000 });

    shContext.currentAccount = account;
    console.log(`Logged in as: ${account.displayName} (Fan)`);
});

Given('I am logged in as management {string}', async ({ page, shContext }, accountId: string) => {
    const account = getTestAccount(accountId);
    const signInPage = new SignInPage(page);

    await signInPage.gotoSignIn();
    await signInPage.emailInput.fill(account.email);
    await signInPage.passwordInput.fill(account.password);
    await signInPage.loginButton.click();
    await page.waitForURL('**/dashboard', { timeout: 60000 });

    shContext.currentAccount = account;
    console.log(`Logged in as: ${account.displayName} (Management)`);
});

When('I refresh the page', async ({ page, shContext }) => {
    // Refresh current page and wait for load
    // Use currentPage if available (multi-account scenario)
    const activePage = shContext.currentPage || page;

    await activePage.reload();
    await activePage.waitForLoadState('domcontentloaded');
});

// =============================================================================
// MULTI-ACCOUNT SUPPORT
// =============================================================================

/**
 * Switch to another account without re-login
 * Uses existing browser context if available, creates new one if needed
 * Generic step that works for all test scenarios (fan, management, etc.)
 */
When('I switch to account {string}', async ({ switchToAccount, shContext, page: oldPage }, accountId: string) => {
    const { page: newPage } = await switchToAccount(accountId);

    // Update shContext to use the new page for subsequent steps
    shContext.currentPage = newPage;

    console.log(`🔄 Switched to account: ${shContext.currentAccount?.displayName}`);

    // Return the new page so subsequent steps use it
    return { page: newPage };
});

When('I login with storage state as fan {string}', async ({ switchToAccount, shContext, page, context }, accountId: string) => {
    // Switch to storage state account
    const { page: newPage } = await switchToAccount(accountId);
    
    // Update shContext to use the new page for subsequent steps
    shContext.currentPage = newPage;

    // Close default page/context to avoid 2 browser windows
    if (context && newPage !== page && !page.isClosed()) {
        await page.close().catch(() => { }); // Ignore errors if already closed
        await context.close().catch(() => { }); // Close default context
    }
});

When(/I login with storage state as (?:management|manager) "(.*)"/, async ({ switchToAccount, shContext, page, context }, accountId: string) => {
    // Switch to storage state account
    const { page: newPage } = await switchToAccount(accountId);
    
    // Update shContext to use the new page for subsequent steps
    shContext.currentPage = newPage;

    // Close default page/context to avoid 2 browser windows
    if (context && newPage !== page && !page.isClosed()) {
        await page.close().catch(() => { });
        await context.close().catch(() => { });
    }
});
