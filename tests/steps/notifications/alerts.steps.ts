import { When, Then } from '../../fixtures';
import { expect } from '@playwright/test';

// =============================================================================
// RBS-624 / RBS-625 / RBS-626 / RBS-627 — ALERTS (J24)
// =============================================================================

// RBS-627: Cancel the vetoed idea in Management Portal (triggers fan alert)
When('I cancel the created idea in Management Portal', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;
    if (!shContext.createdIdeaTitle) throw new Error('No created idea title in context');

    const cancelBtn = activePage
        .locator('button.bg-neutral-300')
        .filter({ hasText: /^cancel$/i })
        .first();
    await cancelBtn.waitFor({ state: 'visible', timeout: 10000 });
    await cancelBtn.click();

    const modal = activePage
        .locator('dialog, [role="dialog"], .ant-modal-content, [class*="modal"]')
        .filter({ hasText: /canceling is quite a big move/i })
        .first();
    await modal.waitFor({ state: 'visible', timeout: 10000 });

    // Ant Design checkbox renders the native input off-screen — dispatchEvent bypasses the bounding box check
    const firstCheckboxInput = modal.locator('input[type="checkbox"]').first();
    await firstCheckboxInput.waitFor({ state: 'attached', timeout: 5000 });
    await firstCheckboxInput.dispatchEvent('click');

    const explanationBox = modal
        .locator('textarea[placeholder*="expound"], textarea[placeholder*="cancellation"]')
        .first();
    await explanationBox.waitFor({ state: 'visible', timeout: 5000 });
    await explanationBox.fill('Automation cancel reason for alert testing');

    // Button is disabled until a reason is selected
    const cancelIdeaBtn = modal.locator('button').filter({ hasText: /cancel idea/i }).first();
    await expect(cancelIdeaBtn).toBeEnabled({ timeout: 5000 });
    // Use dispatchEvent to bypass Playwright's strict bounding box clipping on tall modals
    await cancelIdeaBtn.dispatchEvent('click');

    await activePage.waitForLoadState('domcontentloaded');
    await activePage.waitForTimeout(1500); // Allow backend to register cancellation
});

// RBS-626: System alert popup (SweetAlert2) appears right after fan logs in
Then('the system alert popup should be visible', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;
    const popup = activePage.locator('.swal2-popup.swal2-modal.swal2-show').first();
    await expect(popup, 'System alert popup should be visible after login').toBeVisible({ timeout: 15000 });
});

// RBS-626: Dismiss popup by clicking outside on the SweetAlert2 backdrop
When('I dismiss the system alert popup', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;
    const popup = activePage.locator('.swal2-popup.swal2-modal.swal2-show').first();
    await popup.waitFor({ state: 'visible', timeout: 10000 });

    const backdrop = activePage.locator('.swal2-container').first();
    await backdrop.waitFor({ state: 'visible', timeout: 5000 });

    const popupBox = await popup.boundingBox();
    if (popupBox) {
        await activePage.mouse.click(popupBox.x + popupBox.width / 2, popupBox.y - 20);
    } else {
        await backdrop.click({ position: { x: 10, y: 10 } });
    }

    await popup.waitFor({ state: 'hidden', timeout: 10000 });
});

// RBS-577 [J18-TC02]: Badge should show a non-zero unread count after notifications are triggered
Then('the notification badge should show an unread count', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;
    const badge = activePage.locator('div.w-7.h-7.relative').locator('div.absolute').first();
    await expect(badge, 'Notification badge should be visible with an unread count').toBeVisible({ timeout: 15000 });
    const countText = await badge.textContent();
    const count = parseInt(countText?.trim() || '0', 10);
    expect(count, 'Notification unread count should be greater than 0').toBeGreaterThan(0);
});

// RBS-560 [J13-TC03]: After Mark All as Read the badge should be gone
Then('the notification unread badge should not be visible', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;
    const badge = activePage.locator('div.w-7.h-7.relative').locator('div.absolute').first();
    await expect(badge, 'Notification badge should not be visible after marking all as read').not.toBeVisible({ timeout: 15000 });
});

// RBS-558 [J13-TC01]: Notification bell badge shows unread count
Then('the notification bell should show an unread notification count', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;
    const badge = activePage.locator('div.w-7.h-7.relative').locator('div.absolute').first();

    await expect(badge, 'Notification bell should display an unread count badge').toBeVisible({ timeout: 15000 });
    const countText = await badge.textContent();
    const count = parseInt(countText?.trim() || '0', 10);
    expect(count, 'Unread notification count should be greater than 0').toBeGreaterThan(0);
    (shContext as any).initialNotificationCount = count;
});

// RBS-558 [J13-TC01]: Idea promoted to proposal notification is visible in the panel
Then('I should see the idea promoted notification in the notification panel', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;
    const notification = activePage
        .locator('div.notification')
        .locator('div.min-h-\\[46px\\]')
        .filter({ hasText: /became a proposal/i })
        .first();
    await expect(notification, 'Idea promoted notification should be visible in the notification panel').toBeVisible({ timeout: 10000 });
});

// RBS-558 [J13-TC01]: Click View on the idea promoted notification to mark it as read
When('I click on the idea promoted notification', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;
    const notification = activePage
        .locator('div.notification')
        .locator('div.min-h-\\[46px\\]')
        .filter({ hasText: /became a proposal/i })
        .first();
    await notification.waitFor({ state: 'visible', timeout: 10000 });
    const viewBtn = notification.locator('button.text-violet-200').first();
    await viewBtn.waitFor({ state: 'visible', timeout: 5000 });
    await viewBtn.click();
});

// RBS-558 [J13-TC01]: Badge count should decrement after the notification is viewed
Then('the notification unread count should have decreased', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;
    const initialCount: number = (shContext as any).initialNotificationCount ?? 1;
    const badge = activePage.locator('div.w-7.h-7.relative').locator('div.absolute').first();

    // Wait silently until the badge no longer shows the initial count.
    // Built-in Playwright assertion retries internally — no intermediate failures shown in Allure.
    await expect(badge, 'Notification badge count should update after viewing the notification').not.toHaveText(
        String(initialCount),
        { timeout: 30000 }
    );

    // Badge changed — confirm the new count is strictly less than the initial
    const isBadgeVisible = await badge.isVisible().catch(() => false);
    if (isBadgeVisible) {
        const countText = await badge.textContent();
        const newCount = parseInt(countText?.trim() || '0', 10);
        expect(newCount, 'Notification unread count should have decreased after viewing the notification').toBeLessThan(initialCount);
    }
    // Badge no longer visible means count reached 0 — also a valid decrement
});

// RBS-624: Click notification bell icon in the header
When('I click the notification bell', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;
    const bell = activePage
        .locator('img.notification, img[src*="alerts"][class*="cursor-pointer"]')
        .first();
    await bell.waitFor({ state: 'visible', timeout: 10000 });
    // force: true required — the badge overlay intercepts the hit-test when count > 1 digit
    await bell.click({ force: true });

    // Wait for the notification dropdown to be visible before proceeding
    await activePage
        .locator('[class*="notification"]')
        .filter({ hasText: /see all notifications/i })
        .waitFor({ state: 'visible', timeout: 10000 });
});

// RBS-624: Notifications list contains the cancelled idea alert
Then('the alerts list should contain an alert for the cancelled idea', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;
    const cancelledItem = activePage.getByText(/cancelled by management/i).first();
    await expect(cancelledItem, 'Cancelled idea notification should be visible in the list').toBeVisible({ timeout: 15000 });
});

// RBS-625: Alert detail drawer is visible after clicking View
Then('the alert detail should be visible', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;
    const drawer = activePage
        .locator('.proposal-detail-modal, [class*="proposal-detail"]')
        .first();
    await expect(drawer, 'Alert detail drawer should be visible').toBeVisible({ timeout: 10000 });
});

// RBS-625: Close alert detail drawer via the ">" back arrow
When('I close the alert detail drawer', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;
    const closeArrow = activePage
        .locator('.proposal-detail-modal svg.absolute.cursor-pointer, .proposal-detail-modal svg[class*="cursor-pointer"]')
        .first();
    await closeArrow.waitFor({ state: 'visible', timeout: 10000 });
    // Bypasses the Playwright error: Element is outside of the viewport
    await closeArrow.dispatchEvent('click');

    // Drawer closes via CSS translateX transition, not DOM removal — wait for animation to settle
    await activePage.waitForFunction(
        () => {
            const el = document.querySelector('.proposal-detail-modal');
            return !el || el.classList.contains('translate-x-full') || window.getComputedStyle(el).transform.includes('1, 0, 0, 1');
        },
        { timeout: 5000 }
    ).catch(() => {});
});
