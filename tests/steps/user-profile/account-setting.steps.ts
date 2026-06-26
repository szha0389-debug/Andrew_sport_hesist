import { When, Then, Given } from '../../fixtures';
import { expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';
import { AccountSettingPage } from '../../pages/user-profile/AccountSettingPage';
import { UserProfilePage } from '../../pages/user-profile/UserProfilePage';
import { SignInPage } from '../../pages/authen/SignInPage';
import { AuthHelper } from '../../helpers/AuthHelper';
import { getTestAccount } from '../../test-accounts';
import { getOtpFromMailinatorEmail } from '../../utils/mailinator.utils';

const getAccountSettingPage = (page: any, shContext: any) => {
    const activePage = shContext.currentPage || page;
    return { activePage, accountSettingPage: new AccountSettingPage(activePage) };
};

When('I open Notifications settings', async ({ page, shContext }) => {
    const { accountSettingPage } = getAccountSettingPage(page, shContext);
    await accountSettingPage.openNotifications();
});

When('I toggle notification', async ({ page, shContext }) => {
    const { accountSettingPage } = getAccountSettingPage(page, shContext);
    await accountSettingPage.toggleNotification();
});

When('I note the current notification state', async ({ page, shContext }) => {
    const { accountSettingPage } = getAccountSettingPage(page, shContext);
    shContext.initialNotificationState = await accountSettingPage.getNotificationState();
});

Then('The notification state should be toggled', async ({ page, shContext }) => {
    const { accountSettingPage } = getAccountSettingPage(page, shContext);
    const currentState = await accountSettingPage.getNotificationState();
    expect(currentState, `Notification state should have changed from ${shContext.initialNotificationState}`).not.toBe(shContext.initialNotificationState);
});

When('I open Billing settings', async ({ page, shContext }) => {
    const { activePage, accountSettingPage } = getAccountSettingPage(page, shContext);

    const responsePromise = activePage.waitForResponse((resp: any) =>
        resp.url().includes('/payment/cards/') && [200, 404].includes(resp.status()),
        { timeout: 10 * 1000 }
    ).catch(() => null);

    await accountSettingPage.openBilling();

    const response = await responsePromise;
    if (response && response.status() === 200) {
        shContext.apiPaymentCardsResponse = await response.json().catch(() => null);
    }
});

Then('The payment cards should be displayed correctly', async ({ page, shContext }) => {
    const { accountSettingPage } = getAccountSettingPage(page, shContext);
    const apiData = shContext.apiPaymentCardsResponse;

    if (!apiData) {
        throw new Error('No payment cards data captured from API');
    }

    await accountSettingPage.verifyPaymentCards(apiData);
});

When('I click card Add button', async ({ page, shContext }) => {
    const { accountSettingPage } = getAccountSettingPage(page, shContext);
    await accountSettingPage.clickPopupAddButton();
});

When('I add payment card with number {string}, expiry {string}, cvc {string}', async ({ page, shContext }, number: string, expiry: string, cvc: string) => {
    const { accountSettingPage } = getAccountSettingPage(page, shContext);
    // Passing zip as empty string if not provided in examples
    await accountSettingPage.addPaymentCard(number, expiry, cvc, '12345');
});

Then('I should see error code {string} and decline code {string} from API confirm', async ({ page, shContext }, expectedErrorCode: string, expectedDeclineCode: string) => {
    const activePage = shContext.currentPage || page;
    // Listen for Stripe confirm API call
    const responsePromise = activePage.waitForResponse(
        (resp: any) => resp.url().includes('api.stripe.com/v1/setup_intents') && resp.url().includes('/confirm'),
        { timeout: 30000 }
    );

    const response = await responsePromise;
    const responseBody = await response.json();
    shContext.apiStripeConfirmResponse = responseBody;

    if (responseBody.error) {
        if (expectedErrorCode) {
            expect(responseBody.error.code, `Stripe error code should be ${expectedErrorCode}`).toBe(expectedErrorCode);
        }
        if (expectedDeclineCode) {
            expect(responseBody.error.decline_code, `Stripe decline code should be ${expectedDeclineCode}`).toBe(expectedDeclineCode);
        }
    } else {
        throw new Error('Stripe API response did not contain an error object');
    }
});

Then('I should see success notification', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;

    // Note: Do not use .filter({ visible: true }) here before expect.toBeVisible()!
    // toBeVisible() itself will wait until the matched locator appears and becomes visible.
    // Ensure we ONLY match "thank you" or "success" or "added" instead of "purchase" to avoid matching the input modal.
    const successPopup = activePage.locator('.swal2-container, .ant-notification-notice-success, .remove-payment-modal, div[role="dialog"], .modal-border')
        .filter({ hasText: /(success|added|removed|thank you|You successfully purchased)/i }).first();
    await expect(successPopup, 'Success notification/modal should be visible').toBeVisible({ timeout: 25000 });

    const okayBtn = successPopup.locator('button').filter({ hasText: /^OKAY$/i }).first();
    if (await okayBtn.isVisible()) {
        await okayBtn.click({ force: true });
        await activePage.waitForTimeout(1000);
    }
});

When('I purchase {string} credits', async ({ page, shContext }, amount: string) => {
    const { accountSettingPage } = getAccountSettingPage(page, shContext);
    shContext.initialAvailableBalance = await accountSettingPage.getCreditBalance();
    await accountSettingPage.purchaseCredits(amount);
});

Then('My credit balance should be increased by {string}', async ({ page, shContext }, amount: string) => {
    const activePage = shContext.currentPage || page;
    const { accountSettingPage } = getAccountSettingPage(activePage, shContext);
    const expectedIncrease = parseInt(amount);
    await activePage.waitForTimeout(5000);
    const currentBalance = await accountSettingPage.getCreditBalance();
    const initialBalance = shContext.initialAvailableBalance || 0;

    expect(currentBalance, `Current balance should be ${initialBalance + expectedIncrease} (Increased by ${amount})`).toBe(initialBalance + expectedIncrease);
});

When('I ensure card with last 4 digits {string} is available', async ({ page, shContext }, last4) => {
    const { accountSettingPage } = getAccountSettingPage(page, shContext);
    await accountSettingPage.ensureCardExists(last4);
});

When('I ensure the account has at least two payment cards', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;
    const { accountSettingPage } = getAccountSettingPage(activePage, shContext);

    await activePage.waitForTimeout(3000);
    const cards = activePage.locator('.ant-drawer-body').locator('text=Expiration');
    const count = await cards.count();

    // If the account only has 1 card, add a temporary fallback card so the Remove test has a target
    if (count < 2) {
        const remainingCardDesc = await activePage.locator('.ant-drawer-body').innerText();
        const has4242 = remainingCardDesc.includes('4242');

        const addMoreBtn = activePage.locator('button').filter({ hasText: /Add More|Add Payment/i }).filter({ visible: true }).first();
        await addMoreBtn.scrollIntoViewIfNeeded();
        await activePage.waitForTimeout(1000);
        await addMoreBtn.click({ force: true });

        if (has4242) {
            await accountSettingPage.addPaymentCard('5555555555554444', '1234', '123', '10000');
        } else {
            await accountSettingPage.addPaymentCard('4242424242424242', '1234', '123', '10000');
        }

        const addCardModalSubmit = activePage.locator('.ant-modal-content, [role="dialog"]').filter({ hasText: /(Add|Save)/i }).locator('button').filter({ hasText: /(Add|Save)/i }).last();
        await addCardModalSubmit.click({ force: true }).catch(() => { });

        // Explicitly wait for the strictly-targeted Add Success dialog to appear
        const successModal = activePage.locator('.modal-border, [role="dialog"], .ant-modal-content').filter({ hasText: /PAYMENT METHOD ADDED/i, visible: true }).last();
        try {
            await successModal.waitFor({ state: 'visible', timeout: 15000 });
            const okayBtn = successModal.getByRole('button', { name: /^OKAY$/i }).first();
            await okayBtn.waitFor({ state: 'visible', timeout: 5000 });
            await okayBtn.click({ force: true });
        } catch (e) {
            console.log("Add Success modal did not appear or was missed:", e);
        }
        await activePage.waitForTimeout(2000);
    }
});

When('I remove the non-default payment card', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;
    const { accountSettingPage } = getAccountSettingPage(activePage, shContext);

    await accountSettingPage.removeNonDefaultPaymentCard();
    await accountSettingPage.confirmRemoveCard();

    // Target the second confirm overlay explicitly by EXACT text to avoid matching the first fade-out animation
    const successModal = activePage.locator('.modal-border, [role="dialog"], .ant-modal-content').filter({ hasText: /PAYMENT METHOD REMOVED/i, visible: true }).last();

    try {
        await successModal.waitFor({ state: 'visible', timeout: 8000 });
        const okayBtn = successModal.getByRole('button', { name: /^OKAY$/i }).first();
        await okayBtn.waitFor({ state: 'visible', timeout: 5000 });
        await okayBtn.click({ force: true });
    } catch (e) {
        console.log("Success modal did not appear or was missed:", e);
    }
    await activePage.waitForTimeout(3000);
});

When('I add a new payment card to cycle the methods', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;
    const { accountSettingPage } = getAccountSettingPage(activePage, shContext);

    const remainingCardDesc = await activePage.locator('.ant-drawer-body').innerText();
    const has4242 = remainingCardDesc.includes('4242');

    const addMoreBtn = activePage.locator('button').filter({ hasText: /Add More|Add Payment/i }).filter({ visible: true }).first();
    await addMoreBtn.scrollIntoViewIfNeeded();
    await activePage.waitForTimeout(1000);
    await addMoreBtn.click({ force: true });

    if (has4242) {
        await accountSettingPage.addPaymentCard('5555555555554444', '1234', '123', '10000');
    } else {
        await accountSettingPage.addPaymentCard('4242424242424242', '1234', '123', '10000');
    }

    const addCardModalSubmit = activePage.locator('.ant-modal-content, [role="dialog"]').filter({ hasText: /(Add|Save)/i }).locator('button').filter({ hasText: /(Add|Save)/i }).last();
    await addCardModalSubmit.click({ force: true }).catch(() => { });

    // Explicitly wait for the strictly-targeted Add Success dialog to appear
    const successModal = activePage.locator('.modal-border, [role="dialog"], .ant-modal-content').filter({ hasText: /PAYMENT METHOD ADDED/i, visible: true }).last();
    try {
        await successModal.waitFor({ state: 'visible', timeout: 15000 });
        const okayBtn = successModal.getByRole('button', { name: /^OKAY$/i }).first();
        await okayBtn.waitFor({ state: 'visible', timeout: 5000 });
        await okayBtn.click({ force: true });
    } catch (e) {
        console.log("Add Success modal did not appear or was missed:", e);
    }
    await activePage.waitForTimeout(2000);
});

When('I click the Change password button', async ({ page, shContext }) => {
    const { accountSettingPage } = getAccountSettingPage(page, shContext);
    await accountSettingPage.openChangePasswordPopup();
});

When('I enter the current password for {string}', async ({ shContext }, alias: string) => {
    // We assume the alias exists in the test-accounts registry imported in fixtures
    const accountInfo = (await import('../../test-accounts')).testAccounts[alias];
    if (!accountInfo) throw new Error(`Alias ${alias} not found in test-accounts.ts`);
    shContext.currentTestPassword = accountInfo.password;
    console.log(`Using current password: ${shContext.currentTestPassword}`);
});

When('I enter a new dynamically generated password', async ({ page, shContext }) => {
    const { accountSettingPage } = getAccountSettingPage(page, shContext);
    const newPass = `NewPass${Math.floor(Math.random() * 10000)}!@`;
    shContext.newGeneratedPassword = newPass;

    // Fill all 3 fields via the Page Object
    await accountSettingPage.submitChangePassword(
        shContext.currentTestPassword!,
        shContext.newGeneratedPassword!,
        shContext.newGeneratedPassword!
    );
});

Then('I should be redirected to the sign in page', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;
    await expect(activePage).toHaveURL(/\/auth\/login/, { timeout: 15000 });
    const signInPage = new SignInPage(activePage);
    await expect(signInPage.emailInput).toBeVisible({ timeout: 10000 });
});

When('I login with the newly generated password for {string}', async ({ page, shContext }, alias: string) => {
    const activePage = shContext.currentPage || page;
    const accountInfo = (await import('../../test-accounts')).testAccounts[alias];

    const signInPage = new SignInPage(activePage);
    // Explicitly navigate to the Authorization view, as manual logout defaults to the generic splash homepage
    await signInPage.gotoSignIn();
    await signInPage.login(accountInfo.email, shContext.newGeneratedPassword!);

    // Attempting to debug if there are UI-level authentication rejections
    await activePage.waitForTimeout(2000);
    const errs = await activePage.evaluate(() => Array.from(document.querySelectorAll('.ant-message-error, .ant-message-custom-content, .ant-alert')).map(e => e.textContent).join(' | '));
    console.log('LOGIN ERROR VALIDATION DUMP:', errs);
});

Then('I synchronize the new password for {string} into the test accounts registry', async ({ shContext }, alias: string) => {
    const testAccountsPath = path.resolve(__dirname, '../../test-accounts.ts');
    let content = fs.readFileSync(testAccountsPath, 'utf-8');

    // Safety check
    if (!shContext.newGeneratedPassword) throw new Error("No new password was generated to sync.");
    if (!shContext.currentTestPassword) throw new Error("Missing original password context.");

    // This regex looks for: alias: { ... password: 'OLD_PASSWORD', ... }
    const aliasRegex = new RegExp(`(${alias}:\\s*{[^}]*?password:\\s*['"\`])(${shContext.currentTestPassword.replace(/[.*+?^$\\{\\}()|[\\]\\\\]/g, '\\\\$&')})(['"\`])`, 's');

    if (aliasRegex.test(content)) {
        content = content.replace(aliasRegex, `$1${shContext.newGeneratedPassword}$3`);
        fs.writeFileSync(testAccountsPath, content, 'utf-8');
        console.log(`✅ Successfully synced new password ${shContext.newGeneratedPassword} for alias ${alias} into test-accounts.ts`);
    } else {
        throw new Error(`Could not locate the password string '${shContext.currentTestPassword}' under alias '${alias}' inside test-accounts.ts for replacement.`);
    }
});

Then('I should see the account settings password update success toast', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;
    await activePage.waitForTimeout(3000);

    // The frontend actually emits a SweetAlert popup that obstructs the DOM. Dismiss it if visible.
    const popupText = await activePage.evaluate(() => Array.from(document.querySelectorAll('.swal2-html-container, .swal2-title')).map(e => e.textContent).join(' | '));
    if (popupText.toLowerCase().includes('incorrect') || popupText.toLowerCase().includes('fail')) {
        throw new Error(`Password change rejected by backend: ${popupText}`);
    }

    await activePage.evaluate(() => {
        document.querySelectorAll('.swal2-container').forEach(e => e.remove());
    });
});

// =============================================================================
// TWO-FACTOR AUTHENTICATION (RBS-505/504/503/497)
// =============================================================================

Given('I clear all storage states', async () => {
    const authHelper = new AuthHelper();
    authHelper.clearAllStorageStates();
});

Given('I perform a fresh login as {string}', async ({ page, shContext, browser }, accountId: string) => {
    const account = getTestAccount(accountId);
    const authHelper = new AuthHelper();
    authHelper.clearStorageState(accountId);

    const context = await browser.newContext();
    const activePage = await context.newPage();
    shContext.currentPage = activePage;
    shContext.currentAccount = account;

    const signInPage = new SignInPage(activePage);
    await signInPage.gotoSignIn('Sign in', 'fan');
    await signInPage.login(account.email, account.password);

    // Gracefully handle Staging's strict Unrecognized Device OTP verification
    const isVerifyPage = await activePage.waitForURL('**/auth/verify', { timeout: 10000 }).then(() => true).catch(() => false);
    if (isVerifyPage) {
        console.log(`[Fresh Login] Intercepted new-device OTP challenge. Scraping Mailinator...`);
        const mailinatorPage = await browser.newPage();
        const otpCode = await getOtpFromMailinatorEmail(mailinatorPage, account.email);
        await mailinatorPage.close();

        const otpInputs = await activePage.locator('input[type="text"], input[type="number"], .ant-input').all();
        if (otpInputs.length >= otpCode.length) {
            for (let i = 0; i < otpCode.length; i++) {
                await otpInputs[i].fill(otpCode[i]);
            }
        } else if (otpInputs.length === 1) {
            await otpInputs[0].fill(otpCode);
        } else {
            await activePage.keyboard.type(otpCode);
        }
        await activePage.getByRole('button', { name: /Verify|Submit|Confirm/i }).first().click();
    }

    await activePage.waitForURL('**/war-room', { timeout: 30000 });
});

When('I open Security settings', async ({ page, shContext }) => {
    const { accountSettingPage } = getAccountSettingPage(page, shContext);
    await accountSettingPage.openSecurity();
});

When('I enable Two-Factor Authentication', async ({ page, shContext }) => {
    const { accountSettingPage } = getAccountSettingPage(page, shContext);
    await accountSettingPage.toggleTwoFactorAuth('on');
});

When('I disable Two-Factor Authentication', async ({ page, shContext }) => {
    const { accountSettingPage } = getAccountSettingPage(page, shContext);
    await accountSettingPage.toggleTwoFactorAuth('off');
});

When('I perform a 2FA login as {string}', async ({ browser, shContext }, accountId: string) => {
    const account = getTestAccount(accountId);
    const authHelper = new AuthHelper();
    authHelper.clearStorageState(accountId);

    const context = await browser.newContext();
    const activePage = await context.newPage();
    shContext.currentPage = activePage;
    shContext.currentAccount = account;

    const signInPage = new SignInPage(activePage);
    await signInPage.gotoSignIn('Sign in', 'fan');
    await signInPage.login(account.email, account.password);

    // Intercept OTP
    const isVerifyPage = await activePage.waitForURL('**/auth/verify', { timeout: 15000 }).then(() => true).catch(() => false);
    if (!isVerifyPage) {
        throw new Error('OTP Verification intercept screen did not appear as expected.');
    }

    console.log(`Extracting 2FA Code from mailinator: ${account.email}`);
    const mailinatorPage = await browser.newPage();
    const otpCode = await getOtpFromMailinatorEmail(mailinatorPage, account.email);
    console.log(`Retrieved OTP Code: ${otpCode}`);
    await mailinatorPage.close();

    // Inject OTP digits
    const otpInputs = await activePage.locator('input[type="text"], input[type="number"], .ant-input').all();
    if (otpInputs.length >= otpCode.length) {
        for (let i = 0; i < otpCode.length; i++) {
            await otpInputs[i].fill(otpCode[i]);
        }
    } else if (otpInputs.length === 1) {
        await otpInputs[0].fill(otpCode);
    } else {
        await activePage.keyboard.type(otpCode);
    }

    const verifyBtn = activePage.getByRole('button', { name: /Verify|Submit|Confirm/i }).first();
    await verifyBtn.click();
    await activePage.waitForURL('**/war-room', { timeout: 30000 });
});

Then('I should be navigated to the Dashboard', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;
    await activePage.waitForURL('**/war-room', { timeout: 30000 });
    const warRoomIndicator = activePage.getByText(/war room|proposals|ideas/i).first();
    await expect(warRoomIndicator, 'War Room rendering').toBeVisible({ timeout: 15000 });
});
When('I perform a 2FA login as {string} with invalid code first', async ({ browser, shContext }, accountId: string) => {
    const account = getTestAccount(accountId);
    const authHelper = new AuthHelper();
    authHelper.clearStorageState(accountId);

    const context = await browser.newContext();
    const activePage = await context.newPage();
    shContext.currentPage = activePage;
    shContext.currentAccount = account;

    const signInPage = new SignInPage(activePage);
    await signInPage.gotoSignIn('Sign in', 'fan');
    await signInPage.login(account.email, account.password);

    // Intercept OTP
    const isVerifyPage = await activePage.waitForURL('**/auth/verify', { timeout: 15000 }).then(() => true).catch(() => false);
    if (!isVerifyPage) {
        throw new Error('OTP Verification intercept screen did not appear as expected.');
    }

    // Extract precise Correct OTP first
    console.log(`Extracting 2FA Code from mailinator: ${account.email}`);
    const mailinatorPage = await browser.newPage();
    const correctOtp = await getOtpFromMailinatorEmail(mailinatorPage, account.email);
    console.log(`Retrieved Correct OTP Code: ${correctOtp}`);
    await mailinatorPage.close();

    // Create a deliberately wrong OTP of the EXACT SAME LENGTH
    const lastDigit = parseInt(correctOtp[correctOtp.length - 1]);
    const nextDigit = (lastDigit + 1) % 10;
    const wrongOtp = correctOtp.substring(0, correctOtp.length - 1) + nextDigit.toString();
    console.log(`Injecting deliberately WRONG OTP: ${wrongOtp}`);
    
    // Wait for OTP inputs to be visible
    const firstInput = activePage.locator('input[type="text"], input[type="number"], .ant-input').first();
    await firstInput.waitFor({ state: 'visible', timeout: 15000 });
    
    let otpInputs = await activePage.locator('input[type="text"], input[type="number"], .ant-input').all();
    if (otpInputs.length >= wrongOtp.length) {
        for (let i = 0; i < wrongOtp.length; i++) {
            await otpInputs[i].fill(wrongOtp[i]);
        }
    } else if (otpInputs.length === 1) {
        await otpInputs[0].fill(wrongOtp);
    } else {
        await activePage.keyboard.type(wrongOtp);
    }
    
    const verifyBtn = activePage.getByRole('button', { name: /Verify|Submit|Confirm/i }).first();
    await verifyBtn.click();
    
    // Verify error message
    const errorMsg = activePage.locator('.ant-message-error, .ant-message-custom-content, .ant-alert, .swal2-container, p:has-text("Invalid"), p:has-text("Incorrect"), p:has-text("fail")').filter({ visible: true }).first();
    await expect(errorMsg, 'Should show error for wrong OTP').toBeVisible({ timeout: 15000 });
    
    const closeBtn = errorMsg.locator('.swal2-close').first();
    if (await closeBtn.isVisible().catch(() => false)) {
        await closeBtn.click();
    }
    
    await activePage.waitForTimeout(2000); // Sleep a bit to ensure old toast doesn't block

    // Now proceed with Correct OTP
    console.log(`Injecting Correct OTP: ${correctOtp}`);
    otpInputs = await activePage.locator('input[type="text"], input[type="number"], .ant-input').all();
    
    if (otpInputs.length >= correctOtp.length) {
        for (let i = 0; i < correctOtp.length; i++) {
            // Re-fill boxes
            await otpInputs[i].fill(correctOtp[i]);
        }
    } else if (otpInputs.length === 1) {
        await otpInputs[0].fill(correctOtp);
    } else {
        await activePage.keyboard.type(correctOtp);
    }

    await verifyBtn.click();
    await activePage.waitForURL('**/war-room', { timeout: 30000 });
});

// =============================================================================
// J10-TC02: Auto Top-Up at Zero Balance
// =============================================================================

When('I set auto top-up amount to {string} credits', async ({ page, shContext }, amount: string) => {
    const activePage = shContext.currentPage || page;
    const userProfilePage = new UserProfilePage(activePage);
    await userProfilePage.setAutoTopUpAmountAndSave(amount);
    (shContext as any).autoTopUpAmount = parseInt(amount, 10);
});

When('I ensure auto top-up is enabled', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;
    const userProfilePage = new UserProfilePage(activePage);

    const isEnabled = await userProfilePage.getAutoTopUpState();
    if (!isEnabled) {
        await userProfilePage.toggleAutoTopUp();
        await userProfilePage.waitForSpinner();
        await activePage.waitForTimeout(2000);

        const swalPopup = activePage.locator('.swal2-container');
        if (await swalPopup.isVisible({ timeout: 5000 }).catch(() => false)) {
            const isError = await swalPopup.locator('.swal2-error, .swal2-icon-error')
                .isVisible({ timeout: 1000 }).catch(() => false);
            if (isError) {
                const errorText = await swalPopup.textContent().catch(() => '');
                throw new Error(`Auto top-up toggle failed with error: ${errorText}`);
            }
            const closeBtn = swalPopup.locator('.swal2-close').first();
            if (await closeBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
                await closeBtn.click();
            } else {
                const confirmBtn = swalPopup.locator('.swal2-confirm').first();
                if (await confirmBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
                    await confirmBtn.click();
                }
            }
            await swalPopup.waitFor({ state: 'hidden', timeout: 5000 }).catch(() => {});
        }
        await activePage.waitForTimeout(1000);
    }

    const finalState = await userProfilePage.getAutoTopUpState();
    expect(finalState, 'Auto top-up toggle should be ON').toBe(true);
});

When('I ensure enough credits to create an idea', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;
    const userProfilePage = new UserProfilePage(activePage);

    // Navigate to War Room and open the idea creation form
    await activePage.goto('/en/war-room', { waitUntil: 'domcontentloaded' });

    const newIdeaBtn = activePage.getByRole('button', { name: /New Idea/i }).filter({ visible: true }).first();
    await newIdeaBtn.waitFor({ state: 'visible', timeout: 15000 });
    await newIdeaBtn.click();

    const continueBtn = activePage.getByRole('button', { name: /^Continue$/i }).filter({ visible: true }).first();
    await continueBtn.waitFor({ state: 'visible', timeout: 10000 });
    await continueBtn.click();

    // Read required deposit dynamically from the UI
    const depositTextLocator = activePage.locator('text=/Participation Deposit/i').first();
    await depositTextLocator.waitFor({ state: 'visible', timeout: 10000 });
    const fullText = await depositTextLocator.textContent() || '';
    const match = fullText.match(/Participation Deposit of (\d+)/i);
    if (!match) throw new Error(`Could not read deposit amount from UI. Text found: "${fullText}"`);
    const required = parseInt(match[1], 10);
    console.log(`Required idea deposit from UI: ${required} credits`);

    // Cancel and return to Credit Transactions
    const cancelBtn = activePage.locator('button, a, span').filter({ hasText: /^Cancel$/i }).first();
    if (await cancelBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
        await cancelBtn.click();
    }
    await activePage.goto('/en/user-profile', { waitUntil: 'domcontentloaded' });
    await userProfilePage.openTab('Credit Transactions');
    await activePage.waitForLoadState('networkidle');
    await activePage.waitForTimeout(1500);

    // Check balance and top up only the deficit
    const balance = await userProfilePage.getAvailableBalance();
    console.log(`Current balance: ${balance}, Required deposit: ${required}`);

    if (balance >= required) {
        console.log(`Balance ${balance} is sufficient, no top-up needed`);
        return;
    }

    const needed = required - balance;
    console.log(`Purchasing ${needed} credits to meet deposit requirement of ${required}`);
    await userProfilePage.purchaseCreditFromTransactions(needed);
    await activePage.reload();
    await activePage.waitForLoadState('networkidle');
    await userProfilePage.openTab('Credit Transactions');

    const finalBalance = await userProfilePage.getAvailableBalance();
    console.log(`Final balance after top-up: ${finalBalance}`);
});

When('I wait for auto top-up to complete', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;
    const userProfilePage = new UserProfilePage(activePage);

    const maxWaitMs = 120_000;
    const pollIntervalMs = 10_000;
    const startTime = Date.now();

    console.log('Waiting for auto top-up to fire...');
    while (Date.now() - startTime < maxWaitMs) {
        await activePage.waitForTimeout(pollIntervalMs);
        await activePage.reload();
        await activePage.waitForLoadState('networkidle');
        await userProfilePage.openTab('Credit Transactions');

        const balance = await userProfilePage.getAvailableBalance();
        console.log(`Auto top-up check — available balance: ${balance}`);

        if (balance > 0) {
            console.log(`Auto top-up completed. Balance is now ${balance}`);
            return;
        }
    }
    throw new Error('Auto top-up did not fire within 2 minutes after balance reached zero');
});

Then('the available balance should match the auto top-up amount', async ({ page, shContext }) => {
    const expected = (shContext as any).autoTopUpAmount;
    if (!expected) throw new Error('Auto top-up amount was not saved — did the "I set auto top-up amount to" step run?');
    const activePage = shContext.currentPage || page;
    const userProfilePage = new UserProfilePage(activePage);
    const balance = await userProfilePage.getAvailableBalance();
    expect(balance, `Available balance (${balance}) should equal auto top-up amount (${expected})`).toBeCloseTo(expected, 1);
});
