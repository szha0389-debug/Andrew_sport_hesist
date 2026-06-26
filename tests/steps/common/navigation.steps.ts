import { Given, When } from '../../fixtures';

// =============================================================================
// NAVIGATION
// =============================================================================

Given('I am on the {string} page', async ({ page }, pageName: string) => {
    // Navigate to page by name
    const pageRoutes: { [key: string]: string } = {
        'Sign In': '/auth/login',
        'Sign Up': '/auth/signup',
        'Forgot Password': '/auth/forgot-password',
        'Create New Password': '/create-new-password',
        'War Room': '/war-room',
        'Home': '/',
        'Dashboard': '/dashboard'
        // Add more page mappings as needed
    };

    const route = pageRoutes[pageName];
    if (route) {
        await page.goto(route);
    } else {
        // Fallback: treat as direct URL or path
        await page.goto(pageName);
    }

    await page.waitForLoadState('domcontentloaded');
});

When('I go to {string}', async ({ page, shContext }, destination: string) => {
    // Generic navigation during test flow
    // Use currentPage if available (multi-account scenario), otherwise use default page
    const activePage = shContext.currentPage || page;

    const pageRoutes: { [key: string]: string } = {
        'Sign In': 'auth/login',
        'Sign Up': 'auth/signup',
        'Forgot Password': 'auth/forgot-password',
        'War Room': 'war-room',
        'Home': '',
        'Dashboard': 'dashboard',
        'Proposals': 'proposals',
        'User Profile': 'user-profile',
        'Ideas': 'ideas',
        'Backchat': 'backchat',
        'Club Proposals': 'club-proposals',
        'Appeals': 'appeals',
        'Veto Holds': 'veto-holds'
    };

    const route = pageRoutes[destination] || destination;
    await activePage.goto(`/en/${route}`, { waitUntil: 'domcontentloaded' });

    // Also wait for the common application spinner to disappear if it exists

    const spinner = activePage.locator('.ngx-spinner-overlay, ngx-spinner');
    if (await spinner.isVisible({ timeout: 2000 }).catch(() => false)) {
        await spinner.waitFor({ state: 'hidden', timeout: 30000 });
    }
});

When('I reload the page', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;
    await activePage.reload();
    await activePage.waitForLoadState('load');

    // Wait for common spinner after reload
    const spinner = activePage.locator('.ngx-spinner-overlay, ngx-spinner');
    if (await spinner.isVisible({ timeout: 2000 }).catch(() => false)) {
        await spinner.waitFor({ state: 'hidden', timeout: 30000 });
    }
});
