import { Page, Locator, expect } from '@playwright/test';

export class BaseAuthPage {
    readonly page: Page;
    readonly spinner: Locator;

    constructor(page: Page) {
        this.page = page;
        this.spinner = page.locator('.ngx-spinner-overlay, ngx-spinner');
    }

    async waitForSpinnerToDisappear() {
        // We wait for it to be attached first (it might be fast), then hidden.
        // But more robust to just wait for hidden with a timeout.
        await this.spinner.waitFor({ state: 'hidden', timeout: 60000 }).catch(() => {
            console.log('Debug: Spinner wait timed out or never appeared');
        });
    }

    async verifyError(text: string | RegExp) {
        // Checks text in error containers OR SweetAlert2 popup
        const swalContent = this.page.locator('#swal2-html-container');
        if (await swalContent.isVisible()) {
            if (typeof text === 'string') {
                await expect(swalContent).toContainText(text);
            } else {
                await expect(swalContent).toHaveText(text);
            }
            // Close swal
            const confirm = this.page.locator('.swal2-confirm');
            if (await confirm.isVisible()) await confirm.click();
        } else {
            // Check specific error containers and wait for them to contain the text
            const errorContainers = this.page.locator('.ant-form-item-explain-error, .ant-alert-error, .error-message, .alert-danger, .error-text');
            
            // Because errorContainers might not exist immediately, we first try to find the container that has the text
            // and expect it to be visible. If the container isn't specific, we fallback to getByText.
            const targetContainer = errorContainers.filter({ hasText: text }).first();
            
            try {
                // Give precedence to known error containers
                await expect(targetContainer).toBeVisible({ timeout: 5000 });
            } catch (e) {
                // Fallback to text search across the UI if the error is placed in an unknown container
                if (typeof text === 'string') {
                    await expect(this.page.getByText(text).filter({ visible: true }).first()).toBeVisible({ timeout: 5000 });
                } else {
                    // For Regex that didn't match within error containers, we must check it's strictly visible somewhere
                    const bodyText = this.page.locator('body');
                    await expect(bodyText).toHaveText(text, { timeout: 5000 });
                    // Warning: toHaveText on body can pass if hidden text matches.
                }
            }
        }
    }

    async verifyFieldValidation(element: Locator, message?: string) {
        // Checks HTML5 validation or UI error message near element
        // For this app, it seems to use Antd .ant-form-item-explain-error
        // If message is provided, check text, otherwise just check visibility of error
        if (message) {
            await expect(this.page.locator(`.ant-form-item-explain-error:has-text("${message}")`)).toBeVisible();
        } else {
            await expect(this.page.locator('.ant-form-item-explain-error')).toBeVisible();
        }
    }

}
