import { Page } from '@playwright/test';

export class BasePage {
    readonly page: Page;

    constructor(page: Page) {
        this.page = page;
    }

    /**
     * Waits for any loading spinner to disappear
     */
    async waitForSpinner() {
        const spinners = [
            '.ngx-spinner-overlay',
            'ngx-spinner',
            '.ant-spin',
            '.ant-spin-spinning',
            '.loading-container',
            '.spinner'
        ];

        for (const selector of spinners) {
            const spinner = this.page.locator(selector).first();
            if (await spinner.isVisible().catch(() => false)) {
                await spinner.waitFor({ state: 'hidden', timeout: 30000 }).catch(() => {
                    console.log(`Warning: Spinner ${selector} did not disappear within timeout`);
                });
            }
        }
        // We do not wait for networkidle here because long-polling and websockets cause it to hang until test timeout.
        // Instead we allow the test to quickly proceed as soon as visual spinners collapse.
    }
}
