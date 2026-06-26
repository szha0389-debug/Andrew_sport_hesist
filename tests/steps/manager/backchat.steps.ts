import { expect, Response } from '@playwright/test';
import { When, Then } from '../../fixtures';

// =============================================================================
// MANAGER - BACKCHAT / START ROOM
// =============================================================================

When('I fill in the room topic {string}', async ({ page, shContext }, topic: string) => {
    const activePage = shContext.currentPage || page;

    // Management "Start A Room" form uses placeholder "Room topic..."
    const topicInput = activePage.getByPlaceholder(/Room topic/i).first();
    await topicInput.waitFor({ state: 'visible', timeout: 10000 });
    await topicInput.fill(topic);
});

When('I click invite all users', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;

    // The "Invite ALL users" checkbox has id="invite_all_member" on the management form
    const checkbox = activePage.locator('input#invite_all_member');
    const label = activePage.locator('label:has(input#invite_all_member)');

    await label.waitFor({ state: 'visible', timeout: 10000 });

    const isChecked = await checkbox.isChecked();
    if (!isChecked) {
        await label.click({ force: true });
    }
});

When('I prepare to capture the room creation API response', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;
    shContext.capturedRoomsApiResponse = activePage.waitForResponse(
        (resp: Response) => resp.url().includes('/api/backchat-rooms/') && resp.request().method() === 'POST',
        { timeout: 15000 }
    );
});

Then('the room creation API should return 201 with invited members', async ({ shContext }) => {
    const response = await shContext.capturedRoomsApiResponse;
    expect(response.status()).toBe(201);
    const body = await response.json();
    expect(body.data.invite_members.length).toBeGreaterThan(0);
});
