import { When, Then } from '../../fixtures';
import { expect } from '@playwright/test';
import { SignInPage } from '../../pages/authen/SignInPage';
import { testAccounts } from '../../test-accounts';

// --- Sign In Steps ---

When('I enter valid email and password', async ({ page, shContext }) => {
    const signInPage = new SignInPage(page);
    const account = testAccounts.barcelonaFan_001;
    shContext.lastUsedCredentials = { email: account.email, password: account.password };
    await signInPage.emailInput.fill(account.email);
    await signInPage.passwordInput.fill(account.password);
});

When('I check the consent checkbox', async ({ page }) => {
    const signInPage = new SignInPage(page);
    await signInPage.checkConsent();
});

When('I do not check the consent checkbox', async ({ page }) => {
    const signInPage = new SignInPage(page);
    if (await signInPage.consentCheckbox.isChecked()) {
        await signInPage.consentCheckbox.uncheck();
    }
});

When('I check request \'Remember Me\'', async ({ page }) => {
    const signInPage = new SignInPage(page);
    await signInPage.rememberMeCheckbox.check();
});

Then('I should be logged in successfully', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;
    const signInPage = new SignInPage(activePage);
    const expectedPath = /dashboard|home|war-room|onboarding/;

    // Use centralized throttling handler
    await signInPage.handleThrottlingIfVisible(shContext.lastUsedCredentials);

    // Standard verification
    await import('@playwright/test').then(({ expect }) => {
        expect(activePage, 'Should not still be on the login page after sign in').not.toHaveURL(/login|sign-in/);
        return expect(activePage, 'Should be redirected to an authorized page').toHaveURL(expectedPath, { timeout: 30000 });
    });
});

Then('I should remain logged in after refresh', async ({ page }) => {
    // Wait for initial login to complete before refreshing
    await expect(page, 'Should be on an authorized page before refresh').toHaveURL(/dashboard|home|war-room/, { timeout: 15000 });
    await page.reload();
    await expect(page, 'Should still be logged in (authorized URL) after page refresh').toHaveURL(/dashboard|home|war-room/, { timeout: 15000 });
});

Then('I should see a consent validation error', async ({ page }) => {
    const signInPage = new SignInPage(page);
    await signInPage.verifyError(/consent/i);
});

Then('I should see all Sign In UI elements', async ({ page }) => {
    const signInPage = new SignInPage(page);
    await expect(signInPage.passwordInput, 'Password input should be visible on Sign In page').toBeVisible();
    await expect(signInPage.loginButton, 'Log In button should be visible on Sign In page').toBeVisible();
});

// --- Guest login URL (`/auth/guest-login`): email + club UUID (J01); uses SignInPage helpers ---

When('I navigate to guest login', async ({ page }) => {
    const signInPage = new SignInPage(page);
    await signInPage.gotoGuestLogin();
});

Then('the guest login form should be visible', async ({ page }) => {
    const signInPage = new SignInPage(page);
    await signInPage.expectGuestLoginFormVisible();
});

When('I guest login with email {string} and club UUID {string} and club name {string}', async ({ page, shContext }, email: string, clubUuid: string, clubName: string) => {
    const envKey = clubUuid.startsWith('$') ? clubUuid.slice(1) : null;
    if (envKey && !process.env[envKey]) {
        throw new Error(`Set ${envKey} in .env for guest login (e.g. Bayern or Chelsea club UUID).`);
    }
    const uuid = envKey ? process.env[envKey]! : clubUuid;
    const signInPage = new SignInPage(page);
    await signInPage.fillGuestLoginEmailAndClubUuid(email, uuid);
    await signInPage.submitGuestLogin();
    shContext.guestLoginClubName = clubName;
});

When('I guest login with email {string} and club UUID {string}', async ({ page }, email: string, clubUuid: string) => {
    const signInPage = new SignInPage(page);
    await signInPage.fillGuestLoginEmailAndClubUuid(email, clubUuid);
    await signInPage.submitGuestLogin();
});

Then('War Room should load for the new club', async ({ page }) => {
    const signInPage = new SignInPage(page);
    await signInPage.expectWarRoomOrDashboardLoadedAfterGuestLogin();
});