import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from '../BasePage';

export class AccountSettingPage extends BasePage {
    readonly notificationsMenu: Locator;
    readonly notificationToggle: Locator;
    readonly billingMenu: Locator;
    readonly securityMenu: Locator;
    readonly changePasswordBtn: Locator;

    constructor(page: Page) {
        super(page);

        // Account Settings Drawer
        const drawer = page.locator('.ant-drawer-content');

        // Notifications menu item
        this.notificationsMenu = drawer.locator('.bg-purple-1040').filter({ hasText: 'Notifications' }).first();

        // Notification toggle
        this.notificationToggle = drawer.locator('.ant-switch').first();

        // Billing menu item
        this.billingMenu = drawer.locator('.bg-purple-1040').filter({ hasText: /^Billing$/i }).first();

        // Security menu item
        this.securityMenu = drawer.locator('.bg-purple-1040').filter({ hasText: /^Security$/i }).first();

        // Change password shortcut
        this.changePasswordBtn = drawer.locator('.common-box-shadow').filter({ hasText: 'Password' }).locator('button:has-text("Change")').first();
    }

    async ensureDrawerOpen() {
        const drawerContent = this.page.locator('.ant-drawer-open .ant-drawer-content, .ant-drawer-content').filter({ visible: true }).first();
        if (!await drawerContent.isVisible()) {
            const accountSettingsBtn = this.page.locator('div, p, span').filter({ hasText: /^ACCOUNT SETTINGS$/i }).last();
            await accountSettingsBtn.scrollIntoViewIfNeeded();
            await accountSettingsBtn.click({ force: true });
            await this.waitForSpinner();
            await expect(drawerContent, 'Account Settings drawer should be visible after clicking the menu item').toBeVisible({ timeout: 15000 });
        }
    }

    async openNotifications() {
        await this.ensureDrawerOpen();
        await this.waitForSpinner();
        await expect(this.notificationsMenu, 'Notifications menu item should be visible in the drawer').toBeVisible();
        await this.notificationsMenu.click();
        await this.waitForSpinner();
    }

    async openSecurity() {
        await this.ensureDrawerOpen();
        await this.waitForSpinner();
        await expect(this.securityMenu, 'Security menu item should be visible in the drawer').toBeVisible();
        await this.securityMenu.click();
        await this.waitForSpinner();
    }

    async toggleTwoFactorAuth(targetState: 'on' | 'off') {
        const switchBtn = this.page.locator('button[role="switch"]').first();
        await expect(switchBtn, '2FA Switch must be visible').toBeVisible({ timeout: 10000 });
        const isCurrentlyOn = await switchBtn.getAttribute('aria-checked') === 'true';

        if ((targetState === 'on' && !isCurrentlyOn) || (targetState === 'off' && isCurrentlyOn)) {
            await switchBtn.click({ force: true });
            const saveBtn = this.page.locator('button').filter({ hasText: /SAVE CHANGES/i }).first();
            await expect(saveBtn, 'Save Changes should become enabled').not.toHaveClass(/disabled/, { timeout: 5000 });
            await saveBtn.click({ force: true });
            await this.waitForSpinner();
        }
    }

    async openChangePasswordPopup() {
        await this.ensureDrawerOpen();
        await this.waitForSpinner();
        await expect(this.changePasswordBtn, 'Change Password button should be visible in the Account Settings drawer').toBeVisible();
        await this.changePasswordBtn.click();
        await this.waitForSpinner();
    }

    async openBilling() {
        await this.ensureDrawerOpen();
        await this.waitForSpinner();
        await expect(this.billingMenu, 'Billing menu item should be visible in the drawer').toBeVisible();
        await this.billingMenu.click();
        await this.waitForSpinner();
    }

    async toggleNotification() {
        await this.waitForSpinner();
        await expect(this.notificationToggle, 'Notification toggle should be visible').toBeVisible();
        await this.notificationToggle.click();
    }

    async getNotificationState(): Promise<boolean> {
        await this.waitForSpinner();
        await expect(this.notificationToggle, 'Notification toggle should be visible to read its state').toBeVisible();
        return await this.notificationToggle.isChecked();
    }

    async verifyPaymentCards(apiResponse: any) {
        if (!apiResponse || !apiResponse.results || !Array.isArray(apiResponse.results)) {
            console.log('No card data found in API response.');
            return;
        }

        const cards = apiResponse.results;
        const drawerBody = this.page.locator('.ant-drawer-body');

        for (const cardData of cards) {
            const last4 = cardData.last4;
            const expMonth = cardData.exp_month.toString().padStart(2, '0');
            const expYear = cardData.exp_year;
            const brand = cardData.display_brand || cardData.brand;

            const cardInfoRegex = new RegExp(`${brand}.*${last4}`, 'i');
            await expect(drawerBody.getByText(cardInfoRegex).first(), `Card with brand ${brand} and last4 ${last4} should be visible`).toBeVisible({ timeout: 10000 });

            const expiryText = `Expiration ${expMonth}/${expYear}`;
            await expect(drawerBody.getByText(expiryText).first(), `Card expiry text "${expiryText}" should be visible`).toBeVisible({ timeout: 5000 });
        }
    }

    async addPaymentCard(cardNumber: string, expiry: string, cvc: string, zip: string) {
        const iframeSelector = 'iframe[title*="Secure payment input frame"], iframe[name*="__privateStripeFrame"]';
        const stripeIframe = this.page.frameLocator(iframeSelector).first();

        await this.page.locator(iframeSelector).first().waitFor({ state: 'visible', timeout: 45000 });
        const cardNumberInput = stripeIframe.locator('input[name="number"], input[aria-label="Card number"]');
        const expiryInput = stripeIframe.locator('input[name="expiry"], input[aria-label="Expiration date"]');
        const cvcInput = stripeIframe.locator('input[name="cvc"], input[aria-label="CVC"]');

        await cardNumberInput.waitFor({ state: 'visible', timeout: 15000 });
        await cardNumberInput.click({ force: true });
        await cardNumberInput.pressSequentially(cardNumber, { delay: 50 });

        await expiryInput.waitFor({ state: 'visible', timeout: 5000 });
        await expiryInput.click({ force: true });
        await expiryInput.pressSequentially(expiry, { delay: 20 });

        await cvcInput.waitFor({ state: 'visible', timeout: 5000 });
        await cvcInput.click({ force: true });
        await cvcInput.pressSequentially(cvc, { delay: 20 });

        const postalInput = stripeIframe.locator('input[name="postalCode"], input[aria-label="Postal code"]');
        if (zip && await postalInput.isVisible()) {
            await postalInput.click({ force: true });
            await postalInput.pressSequentially(zip, { delay: 20 });
        }

        await this.page.waitForTimeout(2000);
    }

    async removeNonDefaultPaymentCard() {
        const drawerBody = this.page.locator('.ant-drawer-body');
        // The default card usually hides its remove button. Target the first available Remove trigger.
        const removeBtn = drawerBody.locator('button, span, div').filter({ hasText: /^Remove$/i }).first();
        await removeBtn.scrollIntoViewIfNeeded();
        await expect(removeBtn, 'A Remove button must exist for a non-default card').toBeVisible({ timeout: 15000 });

        // Storing the specific card context before clicking remove (optional mapping depending on DOM tree)
        await removeBtn.click({ force: true });
    }

    async confirmRemoveCard() {
        // Wait for the specific RemovePaymentModal confirmation overlay
        const modal = this.page.locator('.modal-border, [role="dialog"], .ant-modal-content').filter({ hasText: /(remove|delete|yes)/i }).filter({ visible: true }).last();
        await expect(modal, 'Remove Payment Card modal should appear').toBeVisible({ timeout: 10000 });

        // Click the destructive confirmation action
        const confirmBtn = modal.locator('button').filter({ hasText: /(remove|confirm|yes|delete)/i }).first();
        await confirmBtn.click({ force: true });
    }

    async clickPopupAddButton() {
        // Use the specific selector from the provided HTML snippet
        // ant-origin-modal-content seems to be the prefix in this app
        const container = this.page.locator('.ant-origin-modal-content, .ant-modal-content, .ant-drawer-content').filter({ visible: true }).last();

        // Target the button that precisely contains 'Add' to avoid partial matches
        const addButton = container.locator('button').filter({ hasText: /^Add$/ }).first();

        await addButton.waitFor({ state: 'visible', timeout: 10000 });
        await addButton.click({ force: true });
    }

    async ensureCardExists(last4: string) {
        // Simple text-based verification as requested
        const cardText = this.page.getByText(last4).last();

        await cardText.scrollIntoViewIfNeeded();
        await expect(cardText, `Card with last 4 digits "${last4}" should be visible`).toBeVisible({ timeout: 15000 });
    }

    async purchaseCredits(amount: string) {
        // Find the button that opens the modal (usually "PURCHASE CREDIT")
        const purchaseBtn = this.page.getByRole('button', { name: /PURCHASE CREDIT/i }).first();
        await purchaseBtn.waitFor({ state: 'visible', timeout: 10000 });
        await purchaseBtn.click();

        // Find the active purchase modal, bypassing any hidden ones left in the DOM
        const modal = this.page.locator('.modal-border, [role="dialog"], .ant-modal-content').filter({ hasText: /Purchase/i }).filter({ visible: true }).last();
        await expect(modal).toBeVisible({ timeout: 10000 });

        const amountInput = modal.locator('input[inputmode="numeric"]');
        await expect(amountInput).toBeVisible({ timeout: 5000 });
        await amountInput.click({ force: true }).catch(() => { });
        await amountInput.fill(amount, { force: true });

        // Trigger React change events and wait for button to safely become active
        await amountInput.press('Enter');
        await this.page.waitForTimeout(500);

        const confirmBtn = modal.getByRole('button', { name: 'PURCHASE', exact: true }).first();
        await confirmBtn.click({ force: true });
        await this.waitForSpinner();

        // Dismiss success modal (optional, will be handled by steps)
        const successModal = this.page.locator('.modal-border, [role="dialog"], .ant-modal-content').filter({ hasText: /(success|purchased)/i }).filter({ visible: true }).last();
        const okayBtn = successModal.getByRole('button', { name: /^OKAY$/i }).last();

        // Ensure either the popup is there or wait successfully
        if (await successModal.isVisible({ timeout: 6000 }).catch(() => false)) {
            await expect(okayBtn, 'Purchase success modal OKAY button should be visible').toBeVisible({ timeout: 8000 });
            // Let the steps handle clicking OKAY, or we can click it optionally
            await this.page.waitForTimeout(1000);
        }
    }

    async getCreditBalance(): Promise<number> {
        const balanceElement = this.page.locator('.credit-point, .available-balance').first();
        // Wait for the balance value to be rendered instead of returning 0 immediately on SPA load
        await balanceElement.waitFor({ state: 'visible', timeout: 15000 }).catch(() => {});
        if (await balanceElement.isVisible()) {
            const text = await balanceElement.textContent();
            return parseFloat(text?.replace(/[^0-9.]/g, '') || '0');
        }
        return 0;
    }

    async submitChangePassword(currentPass: string, newPass: string, repeatPass: string) {
        // Wait for inputs to be visible
        await this.page.locator('input#current_password').waitFor({ state: 'visible', timeout: 10000 });

        // Fill the fields
        await this.page.locator('input#current_password').fill(currentPass);
        await this.page.locator('input#new_password').fill(newPass);
        await this.page.locator('input#repeat_new_password').fill(repeatPass);

        // Explicitly target the save button tied to the password form to avoid background bleeding
        const saveBtn = this.page.locator('form').filter({ has: this.page.locator('input#new_password') }).locator('button[type="submit"]');
        await import('@playwright/test').then(({ expect }) => expect(saveBtn).toBeEnabled({ timeout: 5000 }));
        await saveBtn.click();
    }
}
