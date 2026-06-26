import { Page, Locator } from '@playwright/test';
import { BaseAuthPage } from './BaseAuthPage';

export class ForgotPasswordPage extends BaseAuthPage {
    readonly forgotEmailInput: Locator;
    readonly sendEmailButton: Locator;
    readonly resetSuccessMessage: Locator;
    readonly resetPasswordLink: Locator; // Mock/Email link
    readonly newPasswordInput: Locator;
    readonly confirmNewPasswordInput: Locator;
    readonly changePasswordButton: Locator;
    readonly proceedButton: Locator;
    readonly resetMethodEmail: Locator;
    readonly passwordRules: Locator;

    constructor(page: Page) {
        super(page);

        // Forgot Password Selectors
        // Updated based on inspection of staging environment
        this.forgotEmailInput = page.locator('#email');
        this.sendEmailButton = page.locator('#idSubmit');
        this.resetSuccessMessage = page.locator('.swal2-popup, text=Email Sent');

        // Intermediate step in Forgot Password
        this.proceedButton = page.locator('button', { hasText: /^PROCEED$/i });
        this.resetMethodEmail = page.locator('.ant-radio-wrapper').filter({ hasText: /email/i });

        // Reset Password Selectors
        this.resetPasswordLink = page.locator('text=Reset Password');
        this.newPasswordInput = page.locator("#new_password");
        this.confirmNewPasswordInput = page.locator("#confirm_password");
        this.changePasswordButton = page.locator("#idSubmit");
        this.passwordRules = page.locator('.auth-password-help, #password_help');
    }

    async gotoForgotPassword() {
        await this.page.goto('/en/auth/forgot-password', { waitUntil: 'domcontentloaded', timeout: 60000 });
        await this.page.waitForLoadState('networkidle');
        await this.waitForSpinnerToDisappear();
    }

    /**
     * Navigates past the reset method selection page if necessary.
     * Useful if we are already on the page but need to ensure we are at input.
     */
    async ensureOnEmailInputPage() {
        if (await this.proceedButton.isVisible({ timeout: 3000 })) {
            await this.proceedButton.click();
            await this.waitForSpinnerToDisappear();
        }
        try {
            await this.forgotEmailInput.waitFor({ state: 'visible', timeout: 5000 });
        } catch (e) {
            throw e;
        }
    }

    /**
     * Complete the request reset flow: Enter email and submit
     */
    async requestReset(email: string) {
        await this.ensureOnEmailInputPage();
        await this.forgotEmailInput.fill(email);
    }

    /**
     * Complete the password update flow on the "Create New Password" page
     */
    async completeReset(newPass: string, confirmPass: string) {
        await this.newPasswordInput.waitFor({ state: 'visible', timeout: 15000 });
        await this.newPasswordInput.fill(newPass);
        await this.confirmNewPasswordInput.fill(confirmPass);
        await this.changePasswordButton.click();
    }

}
