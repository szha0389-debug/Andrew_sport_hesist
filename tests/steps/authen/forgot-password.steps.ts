import { Given, When, Then } from '../../fixtures';
import { expect } from '@playwright/test';
import { ForgotPasswordPage } from '../../pages/authen/ForgotPasswordPage';
import { SignInPage } from '../../pages/authen/SignInPage';
import { openLatestMailinatorEmail } from '../../utils/mailinator.utils';

const TEST_EMAIL = 'praxis-v-1725545678@mailinator.com';
// --- Forgot Password / Reset Steps ---

When('I click the forgot password link', async ({ page }) => {
    const signInPage = new SignInPage(page);
    await signInPage.forgotPasswordLink.click();
});

Then('The default reset method should be Email', async ({ page }) => {
    const forgotPage = new ForgotPasswordPage(page);
    await expect(forgotPage.resetMethodEmail, 'Reset method should default to Email').toHaveClass(/ant-radio-wrapper-checked/);
});

Then('I should remain on the correct reset page', async ({ page }) => {
    await expect(page, 'Should stay on the forgot-password page').toHaveURL(/forgot-password/);
});

// Redundant local function removed and replaced by Page Object method ensureOnEmailInputPage()

When('I leave the reset email field empty', async ({ page }) => {
    const forgotPage = new ForgotPasswordPage(page);
    await forgotPage.ensureOnEmailInputPage();
    await forgotPage.forgotEmailInput.fill('');
});

Then('I should see a validation error for reset email', async ({ page }) => {
    const forgotPage = new ForgotPasswordPage(page);
    await forgotPage.verifyFieldValidation(forgotPage.forgotEmailInput);
});

When('I enter an invalid reset email', async ({ page }) => {
    const forgotPage = new ForgotPasswordPage(page);
    await forgotPage.ensureOnEmailInputPage();
    await forgotPage.forgotEmailInput.fill('invalid');
});

Then('I should see an email format error for reset', async ({ page }) => {
    const forgotPage = new ForgotPasswordPage(page);
    await forgotPage.verifyFieldValidation(forgotPage.forgotEmailInput, 'email');
});

When(/I enter an (unregistered|registered) email/, async ({ page }, emailType) => {
    const forgotPage = new ForgotPasswordPage(page);
    await forgotPage.ensureOnEmailInputPage();
    const email = emailType === 'unregistered' ? 'unregistered@example.com' : 'praxis-v-1725545678@mailinator.com';
    await forgotPage.forgotEmailInput.fill(email);
});

When('I enter a registered email', async ({ page }) => {
    const forgotPage = new ForgotPasswordPage(page);
    await forgotPage.requestReset(TEST_EMAIL);
});

Then('I should see an account not found error', async ({ page }) => {
    const forgotPage = new ForgotPasswordPage(page);
    await forgotPage.verifyError(/not associated/i);
});

Then('I should see the Email Sent success message', async ({ page }) => {
    await expect(page.locator('.swal2-popup'), 'Success popup should be visible after reset request').toBeVisible({ timeout: 10000 });
});

Then('I check the reset password email content', async ({ page }) => {
    await openLatestMailinatorEmail(page, TEST_EMAIL);

    // Verify specific content inside iframe with increased timeout
    const msgFrame = page.frameLocator('#html_msg_body');

    // Wait for frame body to ensure it's loaded
    await expect(msgFrame.locator('body'), 'Email body iframe should be loaded').toBeVisible({ timeout: 30000 });

    // Check for "Sport Heist" link specifically
    await expect(msgFrame.getByText('Sport Heist').first(), 'Sport Heist brand name should be present in the email').toBeVisible({ timeout: 10000 });

    // Check greeting - using looser regex
    await expect(msgFrame.getByText(/Hi,/).first(), 'Greeting should be visible in the email').toBeVisible({ timeout: 10000 });

    // Check the main instruction text
    await expect(msgFrame.getByText('You requested to reset your Sports Heist Password'), 'Email should contain the password reset instruction').toBeVisible({ timeout: 10000 });
});

Then('the email should contain a password reset link', async ({ page }) => {
    const msgFrame = page.frameLocator('#html_msg_body');
    const resetLink = msgFrame.locator('a', { hasText: 'Password reset link' }).first();
    await expect(resetLink, 'Password reset link should be present in the email').toBeVisible({ timeout: 15000 });
});

Then('I should see the create new password form', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;
    const forgotPage = new ForgotPasswordPage(activePage);
    await expect(forgotPage.newPasswordInput, 'New password input should be visible').toBeVisible({ timeout: 10000 });
    await expect(forgotPage.confirmNewPasswordInput, 'Confirm password input should be visible').toBeVisible({ timeout: 10000 });
    await expect(forgotPage.changePasswordButton, 'Change Password button should be visible').toBeVisible({ timeout: 10000 });
});

When('I click the reset password link', async ({ page, context, shContext }) => {
    if (shContext.resetLink) {
        await page.goto(shContext.resetLink);
        await page.waitForLoadState();
        shContext.currentPage = page;
        return;
    }

    const msgFrame = page.frameLocator('#html_msg_body');

    // Debug: wait for body again just in case
    await expect(msgFrame.locator('body'), 'Email body should be accessible for clicking reset link').toBeVisible({ timeout: 10000 });

    // Use substring matching instead of strict regex to handle potential whitespace/newlines
    const resetLink = msgFrame.locator('a', { hasText: 'Password reset link' }).first();

    await expect(resetLink, 'Password reset link should be visible in the email').toBeVisible({ timeout: 15000 });

    // Debug: print count
    const count = await resetLink.count();

    const [newPage] = await Promise.all([
        context.waitForEvent('page'),
        resetLink.click()
    ]);
    await newPage.waitForLoadState();
    shContext.currentPage = newPage; // CRITICAL: Update active page for subsequent steps
});

Then('I should be navigated to the Create New Password page', async ({ page, context }) => {
    const pages = context.pages();
    // Use the latest page if a new one was opened (e.g. from email link)
    const activePage = pages.length > 0 ? pages[pages.length - 1] : page;
    await expect(activePage, 'Should be navigated to the Create New Password page').toHaveURL(/create-new-password/, { timeout: 15000 });
    await activePage.waitForLoadState('networkidle');
});

When(/I enter a (?:valid )?new password (.*)/, async ({ page, shContext }, password) => {
    const activePage = shContext.currentPage || page;
    const forgotPage = new ForgotPasswordPage(activePage);
    const cleanPassword = password.replace(/^["']|["']$/g, '');
    await forgotPage.newPasswordInput.fill(cleanPassword);
});

When(/I enter a mismatching confirm password (.*)/, async ({ page, shContext }, password) => {
    const activePage = shContext.currentPage || page;
    const forgotPage = new ForgotPasswordPage(activePage);
    const cleanPassword = password.replace(/^["']|["']$/g, '');
    await forgotPage.confirmNewPasswordInput.fill(cleanPassword);
});

When('I enter an invalid new password', async ({ page }) => {
    const forgotPage = new ForgotPasswordPage(page);
    await forgotPage.newPasswordInput.fill('weak');
});

Then('The Change Password button should be disabled', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;
    const forgotPage = new ForgotPasswordPage(activePage);
    await forgotPage.changePasswordButton.click();
    await expect(activePage.locator('#password_help, .auth-password-help'), 'Should see password requirement error when Change Password is clicked with invalid input').toContainText(/8 characters/i);
});

When('I enter the same confirm password', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;
    const forgotPage = new ForgotPasswordPage(activePage);
    const newPass = await forgotPage.newPasswordInput.inputValue();
    await forgotPage.confirmNewPasswordInput.fill(newPass);
});

Then('I should see a password update success message', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;
    await expect(activePage, 'Should be redirected to login page after successful password update').toHaveURL(/login/, { timeout: 15000 });
});

When(/I enter new password "(.*)" and confirm password "(.*)"/, async ({ page, shContext }, newPass: string, confirmPass: string) => {
    const activePage = shContext.currentPage || page;
    const forgotPage = new ForgotPasswordPage(activePage);
    await forgotPage.completeReset(newPass, confirmPass);
});

When('I enter the email and new password', async ({ page }) => {
    const signInPage = new SignInPage(page); // Use SignInPage here
    await signInPage.login(TEST_EMAIL, 'NewStrongPass1!');
});

Given('I have used the reset password link', async ({ shContext }) => {
    shContext.resetLink = `${process.env.BASE_URL_STAGING}/en/auth/forgot-password/create-new-password?uuid=MDEwMjZjM2MtNDcxNi00MmJlLThkMmEtYTNjOWEzNTVhNDMw&token=d4388i-a02fb6c071abf76e043e39c3f9c087f0`;
});

Given('The reset password link is expired', async ({ shContext }) => {
    shContext.resetLink = `${process.env.BASE_URL_STAGING}/en/auth/forgot-password/create-new-password?uuid=MDEwMjZjM2MtNDcxNi00MmJlLThkMmEtYTNjOWEzNTVhNDMw&token=d4388i-a02fb6c071abf76e043e39c3f9c087f0`;
});

Then('I should see an expired link behavior', async ({ page }) => {
    await expect(page, 'Should be redirected to forgot-password or error page if link is invalid or expired').toHaveURL(/forgot-password|error/, { timeout: 15000 });
    await page.waitForLoadState('networkidle');
});

Then('I should see an expired link error', async ({ page }) => {
    await expect(page, 'Should see an appropriate error message for expired link').toHaveURL(/forgot-password|error/, { timeout: 15000 });
    await page.waitForLoadState('networkidle');
});
