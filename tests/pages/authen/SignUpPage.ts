import { Page, Locator, expect } from '@playwright/test';
import { BaseAuthPage } from './BaseAuthPage';

export class SignUpPage extends BaseAuthPage {
    readonly signUpEmailInput: Locator;
    readonly signUpPasswordInput: Locator;
    readonly continueButton: Locator;
    readonly passwordRules: Locator;
    readonly signInLink: Locator;

    readonly countryDropdown: Locator;
    readonly provinceDropdown: Locator;
    readonly addressInput: Locator;

    private readonly ANT_DROPDOWN_OPTION = '.ant-select-dropdown:visible .ant-select-item-option';

    constructor(page: Page) {
        super(page);

        this.signUpEmailInput = page.getByPlaceholder('Email', { exact: false });
        this.signUpPasswordInput = page.getByPlaceholder('Password', { exact: false });
        this.continueButton = page.locator("button:has-text('Continue')");
        // Update to target the specific password help ID primarily
        // We use the ID because it exists and is specific.
        this.passwordRules = page.locator('#password_help');
        this.signInLink = page.getByRole('button', { name: /sign in/i }).or(page.locator("button:has-text('Sign In')"));

        this.countryDropdown = page.locator('text=Country').locator('..').locator('select, .ant-select, [role="combobox"]').first();
        this.provinceDropdown = page.locator('text=Province/State').locator('..').locator('select, .ant-select, [role="combobox"]').first();
        this.addressInput = page.locator('#address');
    }

    async gotoSignUp() {
        await this.page.goto('auth/signup', { waitUntil: 'domcontentloaded', timeout: 60000 });
        await this.waitForSpinnerToDisappear();
        // Wait for email input first as it's common
        await this.signUpEmailInput.waitFor({ state: 'visible', timeout: 30000 });

        // Robust check for Sign In page
        const isSignInHeading = await this.page.getByRole('heading', { name: /sign in/i }).isVisible();
        const isSignInText = await this.page.getByText('Sign in', { exact: true }).isVisible();
        const currentUrl = this.page.url();

        if (currentUrl.includes('login') || currentUrl.includes('sign-in') || isSignInHeading || isSignInText) {
            const signUpButton = this.page.getByRole('button', { name: /sign up/i }).or(this.page.getByRole('link', { name: /sign up/i }));
            if (await signUpButton.isVisible()) {
                await signUpButton.click();
                await this.waitForSpinnerToDisappear();
                // Wait for email input again on likely Sign Up page
                await this.signUpEmailInput.waitFor({ state: 'visible', timeout: 30000 });
            } else {
                console.log('Debug: Could not find Sign Up button on login page.');
            }
        }

        await this.continueButton.waitFor({ state: 'visible', timeout: 10000 });
    }

    async signUp(email: string, pass: string) {
        await this.signUpEmailInput.waitFor({ state: 'visible' });
        await this.signUpEmailInput.fill(email);
        await this.signUpPasswordInput.fill(pass);
        await this.continueButton.click();
    }

    async handleThrottling(email: string, pass: string) {
        const throttlingError = this.page.getByText(/Request was throttled/i).filter({ visible: true }).first();
        const closeThrottlingButton = this.page.getByRole('button', { name: /CLOSE/i })
            .or(this.page.locator('button:has-text("CLOSE")'))
            .or(this.page.locator('.swal2-close, .swal2-x, button[aria-label="Close"]'))
            .filter({ visible: true }).first();
        
        if (await throttlingError.waitFor({ state: 'visible', timeout: 5000 }).then(() => true).catch(() => false)) {
            const errorText = await throttlingError.innerText().catch(() => '');
            let waitTime = 60000;
            const match = errorText.match(/in (\d+)\s*second/i);
            if (match && match[1]) {
                waitTime = (parseInt(match[1], 10) + 2) * 1000;
            }
            console.log(`⚠️ Throttling detected on Sign Up: "${errorText}". Waiting ${waitTime}ms to retry...`);
            // Add a short timeout so we don't hang for 30s if there is no popup (e.g. inline errors)
            await closeThrottlingButton.click({ timeout: 2000 }).catch(() => { });
            await this.page.waitForTimeout(waitTime);
            
            // Reload and refill to be completely safe from locked form state
            await this.page.reload({ waitUntil: 'domcontentloaded' });
            await this.waitForSpinnerToDisappear();
            
            // Re-fill the email and password since reload clears them
            await this.signUpEmailInput.waitFor({ state: 'visible' });
            await this.signUpEmailInput.fill(email);
            await this.signUpPasswordInput.fill(pass);
            
            await this.continueButton.click();
            await this.page.waitForTimeout(2000);
        }
    }

    async getAvailableCountries(): Promise<string[]> {
        await this.countryDropdown.click();
        await this.page.waitForTimeout(800);
        const optionLocator = this.page.locator(this.ANT_DROPDOWN_OPTION);
        // Scroll to trigger virtual-scroll rendering of all options
        await this.page.locator('.ant-select-dropdown:visible').first()
            .evaluate(el => { el.scrollTop = el.scrollHeight; })
            .catch(() => {});
        await this.page.waitForTimeout(300);
        const names = await optionLocator.allTextContents();
        await this.page.keyboard.press('Escape');
        return names.map(n => n.trim()).filter(n => n.length > 0);
    }

    async selectCountry(country: string) {
        await this.countryDropdown.click();
        await this.page.keyboard.type(country, { delay: 50 });
        await this.page.waitForTimeout(500);
        const option = this.page.locator(`.ant-select-item-option[title="${country}"], .ant-select-item-option:has-text("${country}")`).first();
        await option.waitFor({ state: 'visible', timeout: 10000 });
        await option.click();
        await this.page.waitForTimeout(1500);
    }

    async isProvinceDropdownEmptyOrDisabled(): Promise<boolean> {
        const wrapper = this.page.locator('text=Province/State').locator('..').locator('.ant-select').first();
        const isDisabled = await wrapper.getAttribute('class')
            .then(c => c?.includes('ant-select-disabled') ?? false)
            .catch(() => false);
        if (isDisabled) return true;

        await this.provinceDropdown.click();
        await this.page.waitForTimeout(500);
        const optionCount = await this.page.locator(this.ANT_DROPDOWN_OPTION).count();
        await this.page.keyboard.press('Escape');
        return optionCount === 0;
    }

    async getProvinceOptionCount(): Promise<number> {
        await this.provinceDropdown.click();
        await this.page.waitForTimeout(1000);
        const count = await this.page.locator(this.ANT_DROPDOWN_OPTION).count();
        await this.page.keyboard.press('Escape');
        return count;
    }

    async searchAddress(text: string) {
        await this.addressInput.clear();
        await this.addressInput.fill(text);
        // Wait for Geoapify autocomplete API response and dropdown render
        await this.page.waitForTimeout(3000);
    }

    async getAddressSuggestions(): Promise<string[]> {
        const searchText = await this.addressInput.inputValue();
        if (!searchText) return [];

        // Walk the DOM to find visible leaf elements below the address input
        // that contain the typed text — works regardless of class names used
        return await this.page.evaluate((text) => {
            const addressInput = document.querySelector('#address') as HTMLElement | null;
            if (!addressInput) return [];
            const inputBottom = addressInput.getBoundingClientRect().bottom;

            const results: string[] = [];
            const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT);

            while (walker.nextNode()) {
                const el = walker.currentNode as Element;
                if (['INPUT', 'TEXTAREA', 'SCRIPT', 'STYLE', 'META'].includes(el.tagName)) continue;
                if (el.children.length > 0) continue;

                const rect = el.getBoundingClientRect();
                const trimmed = (el.textContent ?? '').trim();

                if (
                    rect.width > 50 &&
                    rect.height > 0 &&
                    rect.top > inputBottom &&
                    trimmed.includes(text) &&
                    trimmed.length > text.length
                ) {
                    if (!results.includes(trimmed)) results.push(trimmed);
                }
            }
            return results;
        }, searchText);
    }

    async isAddressFieldEditable(): Promise<boolean> {
        const isDisabled = await this.addressInput.isDisabled().catch(() => true);
        return !isDisabled;
    }

    async verifyProvinceDropdownIsPopulated() {
        const count = await this.getProvinceOptionCount();
        expect(count, 'Province dropdown should have at least one option after selecting a country').toBeGreaterThan(0);
    }

    async verifyProvinceDropdownIsEmptyOrDisabled() {
        const isEmpty = await this.isProvinceDropdownEmptyOrDisabled();
        expect(isEmpty, 'Province dropdown should be empty or disabled when no country is selected').toBe(true);
    }
}
