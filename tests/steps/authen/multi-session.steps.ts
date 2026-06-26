import { Given, When, Then } from '../../fixtures';
import { expect } from '@playwright/test';
import { testAccounts } from '../../test-accounts';

Given('I open two separate browser sessions for {string}', async ({ browser, shContext }, accountId: string) => {
    const account = testAccounts[accountId as keyof typeof testAccounts];
    if (!account) throw new Error(`Account ${accountId} not found!`);
    
    const baseURL = process.env.BASE_URL_STAGING || 'https://stg.sport-heist.thedigitalba.com.au/en/';
    const ctx = shContext as any;
    ctx.sessionA = await browser.newContext({ baseURL });
    ctx.sessionB = await browser.newContext({ baseURL });
    ctx.pageA = await ctx.sessionA.newPage();
    ctx.pageB = await ctx.sessionB.newPage();
    ctx.currentDualAccount = account;
});

When('I login simultaneously in Browser A and Browser B', async ({ shContext, authHelper }) => {
    const ctx = shContext as any;
    console.log('[Multi-Session] Logging in on Browser A...');
    await authHelper.performLogin(ctx.pageA, ctx.currentDualAccount);
    
    console.log('[Multi-Session] Logging in on Browser B...');
    await authHelper.performLogin(ctx.pageB, ctx.currentDualAccount);
});

Then('I verify both sessions have valid JWTs', async ({ shContext, authHelper }) => {
    const ctx = shContext as any;
    const baseURL = process.env.BASE_URL_STAGING || 'https://stg.sport-heist.thedigitalba.com.au/en/';
    
    // Validate session on A
    await ctx.pageA.goto(`${baseURL}war-room`);
    const isLoggedOutA = await authHelper.isRedirectedToLogin(ctx.pageA);
    expect(isLoggedOutA, 'Browser A should be correctly logged in').toBe(false);
    
    // Validate session on B
    await ctx.pageB.goto(`${baseURL}war-room`);
    const isLoggedOutB = await authHelper.isRedirectedToLogin(ctx.pageB);
    expect(isLoggedOutB, 'Browser B should be correctly logged in').toBe(false);
});

When('I log out on Browser A', async ({ shContext }) => {
    const ctx = shContext as any;
    const pageA = ctx.pageA;
    
    const profileAvatar = pageA.locator('.ant-dropdown-trigger, .profile-layout, .avatar-container').first();

    if (await profileAvatar.isVisible()) {
        await profileAvatar.click();
        await pageA.waitForTimeout(500);
    }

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
        const element = pageA.locator(selector).filter({ visible: true });
        if (await element.count() > 0) {
            await element.first().click();
            clicked = true;
            break;
        }
    }

    if (!clicked) {
        console.log('Warning: Could not find a visible Logout button/link');
    }
    
    await pageA.waitForURL('**/login', { timeout: 15000 }).catch(() => { });
});

Then('I verify the session state on Browser B', async ({ shContext, authHelper }) => {
    const ctx = shContext as any;
    const pageB = ctx.pageB;
    
    // Reload Browser B to see if session is maintained
    await pageB.reload();
    await pageB.waitForLoadState('networkidle');
    
    const isLoggedOut = await authHelper.isRedirectedToLogin(pageB);
    
    console.log(`[Multi-Session] Browser B logged out state: ${isLoggedOut}`);
    // Based on Sport Heist policy, logging out on Browser A DOES NOT invalidate the independent JWT on Browser B
    expect(isLoggedOut, 'Expected Browser B to still be active (independent session) when Browser A logs out').toBe(false);
    
    // Clean up
    await ctx.sessionA.close();
    await ctx.sessionB.close();
});
