import { chromium, Browser, BrowserContext, Page } from '@playwright/test';
import { TestAccount } from '../test-accounts';
import { SignInPage } from '../pages/authen/SignInPage';
import * as fs from 'fs';
import * as path from 'path';

/**
 * AuthHelper - Manages authentication with storage state persistence
 * 
 * Features:
 * - Login with storage state caching (fast re-login)
 * - Multiple browser context management
 * - Account switching without re-login
 * - Role-based base URL (Management uses admin portal, Fans use main app)
 */
export class AuthHelper {
    private storageStateDir: string;
    private fanBaseURL: string;
    private managementBaseURL: string;

    constructor(
        fanBaseURL: string = process.env.BASE_URL_STAGING || '',
        managementBaseURL: string = process.env.BASE_URL_STAGING_ADMIN || 'https://stg.sport-heist-admin.thedigitalba.com.au/en/'
    ) {
        this.fanBaseURL = fanBaseURL;
        this.managementBaseURL = managementBaseURL;
        this.storageStateDir = path.join(__dirname, '../.auth');
        this.ensureStorageStateDir();
        console.log(`AuthHelper initialized with fanBaseURL: ${this.fanBaseURL}, mgmtBaseURL: ${this.managementBaseURL}`);
    }

    /**
     * Get base URL for a specific account based on role
     */
    private getBaseURLForAccount(account: TestAccount): string {
        return account.role === 'management' ? this.managementBaseURL : this.fanBaseURL;
    }

    /**
     * Ensure .auth directory exists
     */
    private ensureStorageStateDir(): void {
        if (!fs.existsSync(this.storageStateDir)) {
            fs.mkdirSync(this.storageStateDir, { recursive: true });
            console.log(`✅ Created storage state directory: ${this.storageStateDir}`);
        }
    }

    /**
     * Get storage state file path for an account
     */
    getStorageStatePath(accountId: string): string {
        return path.join(this.storageStateDir, `${accountId}.json`);
    }

    /**
     * Check if storage state exists for an account
     */
    storageStateExists(accountId: string): boolean {
        const filePath = this.getStorageStatePath(accountId);
        return fs.existsSync(filePath);
    }

    /**
     * Clear storage state for an account
     */
    clearStorageState(accountId: string): void {
        const filePath = this.getStorageStatePath(accountId);
        if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
            console.log(`🗑️  Cleared storage state for: ${accountId}`);
        }
    }

    /**
     * Clear all storage states
     */
    clearAllStorageStates(): void {
        if (fs.existsSync(this.storageStateDir)) {
            const files = fs.readdirSync(this.storageStateDir);
            files.forEach(file => {
                fs.unlinkSync(path.join(this.storageStateDir, file));
            });
            console.log(`🗑️  Cleared all storage states`);
        }
    }

    /**
     * Validate session by navigating to a URL and checking for 401s or redirects
     */
    async validateSession(page: Page, url: string): Promise<boolean> {
        let isSessionValid = true;

        // Listener for 401 Unauthorized responses
        const responseListener = (response: any) => {
            if (response.status() === 401) {
                console.log(`⚠️  Detected 401 Unauthorized response from: ${response.url()}`);
                isSessionValid = false;
            }
        };

        page.on('response', responseListener);

        try {
            await page.goto(url);

            // Wait for stable network state (user request)
            await page.waitForLoadState('networkidle', { timeout: 3000 }).catch(() => { });

            // Check if redirected to login page
            if (await this.isRedirectedToLogin(page)) {
                console.log(`⚠️  Redirected to login page`);
                isSessionValid = false;
            }

        } catch (e) {
            console.log(`⚠️  Navigation failed or timed out: ${e}`);
            // If navigation fails, we can't be sure, but safest to assume invalid if it's a network error
            // mostly we care about 401s which would have triggered the listener
        } finally {
            // Remove listener to avoid memory leaks or affecting other tests
            page.off('response', responseListener);
        }

        return isSessionValid;
    }

    /**
     * Check if the current page is redirected to the login page
     */
    async isRedirectedToLogin(page: Page): Promise<boolean> {
        const loginPathPattern = /^\/(?:[a-z]{2}(?:-[A-Z]{2})?\/)?(?:login|sign-in|auth(?:\/|$))/;
        // Use a short networkidle timeout to prevent test from hanging.
        try {
            await page.waitForLoadState('networkidle', { timeout: 3000 }).catch(() => { });
        } catch (e) {
            // Ignore timeout
        }

        // Wait a short amount of time to ensure state has settled
        await page.waitForTimeout(1000);

        const url = page.url();
        const isLogin = url.includes('/login') || url.includes('/sign-in') || url.includes('/auth/');

        if (isLogin) {
            console.log(`🔍 [Auth] Session check: Current URL (${url}) indicates REDIRECTED to login.`);
        } else {
            // Additionally check for existence of some authenticated element if possible
            // This is a "shallow" check to avoid making it too slow
            const loginFormExists = await page.locator('input[type="password"]').isVisible({ timeout: 2000 }).catch(() => false);
            if (loginFormExists) {
                console.log(`🔍 [Auth] Session check: Password field found. Treating as REDIRECTED to login.`);
                return true;
            }
        }
        return isLogin;
    }

    /**
     * Perform the actual login UI flow
     */
    async performLogin(page: Page, account: TestAccount): Promise<void> {
        const signInPage = new SignInPage(page);
        const waitText = account.role === 'management' ? 'Login' : 'Sign in';

        console.log(`🔐 Performing UI login for ${account.role}: ${account.displayName}`);

        const attemptLogin = async () => {
            await signInPage.gotoSignIn(waitText, account.role);

            if (account.role === 'management') {
                await signInPage.managementEmailInput.fill(account.email);
                await signInPage.managementPasswordInput.fill(account.password);
                await signInPage.managementLoginButton.click();
            } else {
                await signInPage.emailInput.fill(account.email);
                await signInPage.passwordInput.fill(account.password);

                // Checkboxes might not be present on all login pages
                if (await signInPage.rememberMeCheckbox.isVisible({ timeout: 2000 }).catch(() => false)) {
                    await signInPage.rememberMeCheckbox.check();
                }
                if (await signInPage.consentCheckbox.isVisible({ timeout: 2000 }).catch(() => false)) {
                    await signInPage.checkConsent();
                }

                await signInPage.loginButton.click();
            }
        };

        await attemptLogin();

        const expectedPath = account.role === 'management' ? /.*dashboard/ : /.*(war-room|\/en\/?$)/;

        // Handle Throttling for Both Roles
        try {
            // Wait for either the URL to change OR the throttling error to appear
            const result = await Promise.race([
                page.waitForURL(expectedPath, { timeout: 60000, waitUntil: 'domcontentloaded' }).then(() => 'success'),
                signInPage.throttlingError.waitFor({ state: 'visible', timeout: 60000 }).then(() => 'throttled')
            ]);

            if (result === 'throttled') {
                const errorText = await signInPage.throttlingError.innerText().catch(() => '');
                let waitTime = 35000; // default safe margin
                const match = errorText.match(/in (\d+)\s*second/i);
                if (match && match[1]) {
                    waitTime = (parseInt(match[1], 10) + 2) * 1000;
                }
                console.log(`⚠️ Throttling detected during storage state login: "${errorText}". Waiting ${waitTime}ms to retry...`);

                await signInPage.closeThrottlingButton.click({ timeout: 2000 }).catch(() => { });
                await page.waitForTimeout(waitTime);
                await page.reload();
                await attemptLogin();
                await page.waitForURL(expectedPath, { timeout: 60000, waitUntil: 'domcontentloaded' });
            }
        } catch (e: any) {
            // Second check just in case race missed it due to some timing
            if (await signInPage.throttlingError.isVisible().catch(() => false)) {
                await signInPage.closeThrottlingButton.click({ timeout: 2000 }).catch(() => { });
                await page.waitForTimeout(35000); // generic wait if text scrape fails
                await page.reload();
                await attemptLogin();
                await page.waitForURL(expectedPath, { timeout: 60000, waitUntil: 'domcontentloaded' });
            } else {
                // Fallback to wait for URL if it's not throttled
                await page.waitForURL(expectedPath, { timeout: 60000, waitUntil: 'domcontentloaded' });
            }
        }
    }

    /**
     * Login and save storage state (if not already cached)
     * Returns a new browser context with the authenticated state
     */
    async loginWithStorageState(
        browser: Browser,
        account: TestAccount,
        videoDir?: string
    ): Promise<BrowserContext> {
        const storageStatePath = this.getStorageStatePath(account.id);
        const baseURL = this.getBaseURLForAccount(account);

        // Configure context options including video if videoDir is provided
        const contextOptions: any = {
            baseURL: baseURL,
        };

        if (videoDir) {
            contextOptions.recordVideo = {
                dir: videoDir,
                size: { width: 1280, height: 720 }
            };
        }

        // If storage state exists, use it
        if (this.storageStateExists(account.id)) {
            console.log(`⚡ Using cached storage state for: ${account.displayName} (${baseURL})`);
            const context = await browser.newContext({
                ...contextOptions,
                storageState: storageStatePath,
            });
            return context;
        }

        // Otherwise, perform login and save storage state
        console.log(`🔐 Performing fresh login for ${account.role}: ${account.displayName} (${baseURL})`);
        const context = await browser.newContext(contextOptions);
        const page = await context.newPage();

        await this.performLogin(page, account);

        // Ensure network is idle to guarantee cookies and local storage items are fully persisted
        await page.waitForLoadState('networkidle', { timeout: 3000 }).catch(() => { });

        // Save storage state
        await context.storageState({ path: storageStatePath });

        return context;
    }

    /**
     * Generate storage states for multiple accounts
     * Useful for setup/warmup before tests
     */
    async generateStorageStates(accounts: TestAccount[]): Promise<void> {
        const browser = await chromium.launch();

        for (const account of accounts) {
            if (!this.storageStateExists(account.id)) {
                console.log(`Generating storage state for: ${account.displayName}`);
                const context = await this.loginWithStorageState(browser, account);
                await context.close();
            } else {
                console.log(`✓ Storage state already exists for: ${account.displayName}`);
            }
        }

        await browser.close();
        console.log(`✅ Storage state generation complete`);
    }

    /**
     * Create a new page from an existing context
     */
    async createPageFromContext(context: BrowserContext): Promise<Page> {
        return await context.newPage();
    }
}
