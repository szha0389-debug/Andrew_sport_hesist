import { When, Then } from '../../fixtures';
import { expect } from '@playwright/test';

Then('I am logged out', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;

    // Optional: wait a moment for any modals or redirects
    await activePage.waitForTimeout(2000);

    // If there is an error modal, let's log its text
    const swal = activePage.locator('.swal2-container');
    if (await swal.isVisible().catch(()=>false)) {
        console.log(`ERROR MODAL VISIBLE: ${await swal.innerText()}`);
    }

    await expect(activePage).toHaveURL(/.*\/login/);
});

When('I try accessing protected page', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;
    await activePage.goto('/en/user-profile');
});

Then('access is denied and I remain logged out', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;
    await expect(activePage).toHaveURL(/.*\/login/);
});
