import { Page, Locator, expect } from '@playwright/test';
import { BaseAuthPage } from './BaseAuthPage';

export class SignInPage extends BaseAuthPage {
    readonly emailInput: Locator;
    readonly passwordInput: Locator;
    readonly loginButton: Locator;
    readonly consentCheckbox: Locator;
    readonly rememberMeCheckbox: Locator;
    readonly signInError: Locator;
    readonly forgotPasswordHeading: Locator;
    readonly forgotPasswordLink: Locator;
    readonly signUpLink: Locator;

    readonly managementEmailInput: Locator;
    readonly managementPasswordInput: Locator;
    readonly managementLoginButton: Locator;
    readonly throttlingError: Locator;
    readonly closeThrottlingButton: Locator;

    constructor(page: Page) {
        super(page);

        // Fan Portal Selectors
        this.emailInput = page.getByPlaceholder(/email/i).or(page.getByRole('textbox', { name: /email/i })).filter({ visible: true }).first();
        this.passwordInput = page.getByPlaceholder(/password/i).or(page.getByRole('textbox', { name: /password/i })).filter({ visible: true }).first();
        this.loginButton = page.locator('button[type="submit"]').filter({ hasText: /sign in|log in/i }).or(page.getByRole('button', { name: /sign in|log in/i })).filter({ visible: true }).last();

        // Management Portal Selectors (Specific IDs)
        this.managementEmailInput = page.locator('input[id="username"]');
        this.managementPasswordInput = page.locator('input[id="password"]');
        this.managementLoginButton = page.locator('button[id="idSubmit"]');

        this.throttlingError = page.getByText(/Request was throttled/i).filter({ visible: true }).first();
        this.closeThrottlingButton = page.getByRole('button', { name: /CLOSE/i })
            .or(page.locator('button:has-text("CLOSE")'))
            .or(page.locator('.swal2-close, .swal2-x, button[aria-label="Close"]'))
            .filter({ visible: true }).first();

        this.rememberMeCheckbox = page.locator('label:has-text("Remember me") input');
        // Using simple matches based on inspection
        this.consentCheckbox = page.locator('label:has-text("Consent to Sports Heist") input, label:has-text("Consent") input');
        this.forgotPasswordHeading = page.locator("h2:has-text('Forget Password')");
        this.forgotPasswordLink = page.getByText('Forget Password').first();
        this.signUpLink = page.locator("button:has-text('Sign up')");

        // Error messages typical in Antd
        this.signInError = page.locator('.ant-form-item-explain-error, .ant-alert-error');
    }

    async gotoSignIn(expectedText: string = 'Sign in', role: string = 'fan') {
        const urlToNav = 'auth/login';
        console.log(`Navigating to ${urlToNav} and waiting for text: ${expectedText}`);

        // Navigate first to set the correct domain context
        await this.page.goto(urlToNav, { waitUntil: 'commit', timeout: 60000 });

        // Clear session data
        await this.page.context().clearCookies();
        await this.page.evaluate(() => {
            localStorage.clear();
            sessionStorage.clear();
        }).catch(() => { }); // Ignore potential errors on blank pages

        // If we were redirected (indicating a session existed), go to login again
        if (!this.page.url().includes('login') && !this.page.url().includes('sign-in')) {
            console.log('Redirected or existing session detected. Reloading login page after cleaning...');
            await this.page.goto(urlToNav, { waitUntil: 'commit', timeout: 60000 });
        }

        await this.waitForSpinnerToDisappear();

        // Use regex for case-insensitivity and filter for visible elements 
        // to avoid getting stuck on hidden metadata/mobile menu items
        const textRegex = new RegExp(expectedText, 'i');
        await this.page.getByText(textRegex).filter({ visible: true }).first().waitFor({ state: 'visible', timeout: 30000 });

        // Also wait for the form itself to be ready
        if (role === 'management') {
            await this.managementEmailInput.waitFor({ state: 'visible', timeout: 15000 });
        } else {
            await this.emailInput.waitFor({ state: 'visible', timeout: 15000 });
        }
    }

    async checkConsent() {
        // The input itself might be hidden by CSS, so we check if the label text is visible
        const consentLabel = this.page.locator('label').filter({ hasText: /Consent/i }).first();
        if (await consentLabel.isVisible()) {
            // Force the check on the underlying input even if it's visually hidden
            await consentLabel.locator('input').check({ force: true });
        }
    }

    async login(email: string, pass: string) {
        await this.emailInput.fill(email);
        await this.passwordInput.fill(pass);
        await this.checkConsent();
        await this.loginButton.click();

        // Handle SweetAlert2 Success/Confirm Popup
        const swalConfirm = this.page.locator('.swal2-confirm');
        if (await swalConfirm.isVisible({ timeout: 15000 }).catch(() => false)) {
            await swalConfirm.click();
        }
    }

    /**
     * Handles throttling that occurs implicitly on page load (e.g., email verification via token).
     * Reloads the page with the token to re-trigger verification.
     */
    async handleVerificationThrottling() {
        if (await this.throttlingError.waitFor({ state: 'visible', timeout: 5000 }).then(() => true).catch(() => false)) {
            const errorText = await this.throttlingError.innerText().catch(() => '');
            let waitTime = 60000;
            const match = errorText.match(/in (\d+)\s*second/i);
            if (match && match[1]) {
                waitTime = (parseInt(match[1], 10) + 2) * 1000;
            }

            console.log(`⚠️ Verification Throttling detected: "${errorText}". Waiting ${waitTime}ms to retry verification...`);
            await this.closeThrottlingButton.click({ timeout: 2000 }).catch(() => { });
            await this.page.waitForTimeout(waitTime);

            // Re-trigger the verification by reloading the token URL.
            await this.page.reload({ waitUntil: 'domcontentloaded' });

            // CRITICAL: We must wait for the new background verify API call to finish before returning, 
            // otherwise login() will race ahead and submit before the user is activated by the backend, 
            // causing an erroneous 'user inactive' error.
            await this.page.waitForResponse(res => res.url().includes('verify') && res.status() !== 204, { timeout: 15000 })
                .catch(() => console.log('Debug: Waited 15s for retry verify response but none seen.'));

            await this.waitForSpinnerToDisappear();
        }
    }

    /**
     * Centralized throttling handler for BDD steps (after manual login clicks)
     */
    async handleThrottlingIfVisible(creds?: { email: string; password: string }) {
        if (await this.throttlingError.waitFor({ state: 'visible', timeout: 5000 }).then(() => true).catch(() => false)) {
            const errorText = await this.throttlingError.innerText().catch(() => '');
            let waitTime = 60000; // default 60s
            const match = errorText.match(/in (\d+)\s*second/i);
            if (match && match[1]) {
                waitTime = (parseInt(match[1], 10) + 2) * 1000;
            }

            console.log(`⚠️ Throttling detected: "${errorText}". Waiting ${waitTime}ms to retry...`);
            await this.closeThrottlingButton.click({ timeout: 2000 }).catch(() => { });
            await this.page.waitForTimeout(waitTime);

            // Navigate to a clean `/login` without the verification query parameter.
            // This prevents the frontend from locked "isSubmitting" states, and also prevents the
            // "user inactive" error caused by re-submitting a consumed ?token= in the URL.
            const cleanUrl = this.page.url().split('?')[0];
            await this.page.goto(cleanUrl, { waitUntil: 'domcontentloaded' });
            await this.waitForSpinnerToDisappear();

            // Retry Login on clean page
            if (creds) {
                await this.login(creds.email, creds.password);
            } else {
                await this.loginButton.click();
            }
        }
    }

    // --- Guest login (`/auth/guest-login`): email + club UUID join flow (J01 / separate from password sign-in) ---

    /** Navigate to guest login (existing email joins a club via UUID). */
    async gotoGuestLogin(): Promise<void> {
        await this.page.goto('auth/guest-login', { waitUntil: 'domcontentloaded', timeout: 60000 });
        await this.waitForSpinnerToDisappear();
    }

    async expectGuestLoginFormVisible(): Promise<void> {
        const emailField = this.page
            .getByPlaceholder(/email/i)
            .or(this.page.getByRole('textbox', { name: /email/i }))
            .first();
        await expect(emailField, 'Guest login form (email field) should be visible').toBeVisible({ timeout: 15000 });
    }

    async fillGuestLoginEmailAndClubUuid(email: string, clubUuid: string): Promise<void> {
        const emailField = this.page
            .getByPlaceholder(/email/i)
            .or(this.page.getByRole('textbox', { name: /email/i }))
            .filter({ visible: true })
            .first();
        await emailField.fill(email);

        const clubField = this.page
            .getByPlaceholder(/club|uuid/i)
            .or(this.page.locator('input[name*="club"], input[id*="club"]'))
            .or(this.page.getByRole('textbox', { name: /club|uuid/i }))
            .filter({ visible: true })
            .first();
        if (await clubField.isVisible({ timeout: 3000 }).catch(() => false)) {
            await clubField.fill(clubUuid);
        } else {
            const select = this.page.locator('.ant-select').filter({ has: this.page.locator('input') }).first();
            if (await select.isVisible({ timeout: 2000 }).catch(() => false)) {
                await select.click();
                await this.page
                    .locator('.ant-select-item-option')
                    .filter({ hasText: clubUuid })
                    .first()
                    .click({ timeout: 5000 })
                    .catch(() => { });
            }
        }
    }

    async submitGuestLogin(): Promise<void> {
        const submitBtn = this.page
            .getByRole('button', { name: /join|continue as guest|sign in|log in|submit/i })
            .filter({ visible: true })
            .first();
        await submitBtn.waitFor({ state: 'visible', timeout: 5000 });
        await submitBtn.click();
        await this.waitForSpinnerToDisappear();
    }

    async expectWarRoomOrDashboardLoadedAfterGuestLogin(): Promise<void> {
        await this.page.waitForLoadState('networkidle');
        const warRoomIndicator = this.page.getByText(/war room|proposals|ideas/i).first();
        await expect(
            warRoomIndicator,
            'War Room or dashboard content should be visible after guest login'
        ).toBeVisible({ timeout: 15000 });
    }
}
