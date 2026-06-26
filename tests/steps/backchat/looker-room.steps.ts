import { Given, When, Then } from '../../fixtures';
import { expect } from '@playwright/test';
import { LookerRoomPage } from '../../pages/backchat/LookerRoomPage';
import { testAccounts, getTestAccount } from '../../test-accounts';

// Locker Room specific steps can be added here.
// Existing steps from backchat.steps.ts are reused.

When('I schedule a new Locker Room for {int} minutes from now:', async ({ page, shContext }, minutes: number, dataTable) => {
    const activePage = shContext.currentPage || page;
    const lookerRoomPage = new LookerRoomPage(activePage);
    const data = dataTable.rowsHash();

    // Wait for drawer
    await activePage.waitForTimeout(2000);

    // Calculate dynamic time
    const now = new Date();
    const futureDate = new Date(now.getTime() + minutes * 60000);

    const dateStr = futureDate.toLocaleDateString('en-GB'); // DD/MM/YYYY
    const timeStr = futureDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });

    // Topic with timestamp for uniqueness
    const timestamp = new Date().toISOString().replace(/[-:T.]/g, '').slice(4, 14);
    const uniqueTopic = `${data.topic} ${timestamp}`;
    shContext.lastCreatedRoomTopic = uniqueTopic;

    await lookerRoomPage.fillRoomDetails({
        topic: uniqueTopic,
        date: dateStr,
        time: timeStr,
        roomType: data.roomType as 'open' | 'locked'
    });
});

Then('I should see the room topic {string} in the Upcoming section', async ({ page, shContext }, topic: string) => {
    const activePage = shContext.currentPage || page;
    const lookerRoomPage = new LookerRoomPage(activePage);

    // If it was dynamically created, we use the stored topic
    const actualTopic = shContext.lastCreatedRoomTopic && shContext.lastCreatedRoomTopic.includes(topic)
        ? shContext.lastCreatedRoomTopic
        : topic;

    const room = lookerRoomPage.getRoomInUpcomingSection(actualTopic);
    await expect(room, `Locker room with topic "${actualTopic}" should be visible in the Upcoming section`).toBeVisible({ timeout: 15000 });
});

Then('I should see the room topic {string} in the Live section', async ({ page, shContext }, topic: string) => {
    const activePage = shContext.currentPage || page;
    const lookerRoomPage = new LookerRoomPage(activePage);

    const actualTopic = shContext.lastCreatedRoomTopic && shContext.lastCreatedRoomTopic.includes(topic)
        ? shContext.lastCreatedRoomTopic
        : topic;

    const room = lookerRoomPage.getRoomInLiveSection(actualTopic);
    await expect(room, `Locker room with topic "${actualTopic}" should be visible in the Live section`).toBeVisible({ timeout: 15000 });
});

When('I click the room topic {string} in the Live section', async ({ page, shContext }, topic: string) => {
    const activePage = shContext.currentPage || page;
    const lookerRoomPage = new LookerRoomPage(activePage);

    const actualTopic = shContext.lastCreatedRoomTopic && shContext.lastCreatedRoomTopic.includes(topic)
        ? shContext.lastCreatedRoomTopic
        : topic;

    const room = lookerRoomPage.getRoomInLiveSection(actualTopic);
    // Clicking exact room type text to avoid matching topic names that contain "Room"
    await room.getByText(/^(Open|Locked)\s*room$|^locked_room$|^open_room$/i).click();
});

Then('I should see exactly {int} host(s) in the room', async ({ page, shContext }, count: number) => {
    const activePage = shContext.currentPage || page;
    const lookerRoomPage = new LookerRoomPage(activePage);

    const hosts = lookerRoomPage.getHostCards();
    await expect(hosts, `Room should have exactly ${count} host card(s)`).toHaveCount(count);
});

Then('I should see exactly {int} audience in the room', async ({ page, shContext }, count: number) => {
    const activePage = shContext.currentPage || page;
    const lookerRoomPage = new LookerRoomPage(activePage);

    const audience = lookerRoomPage.getAudienceCards();
    await expect(audience, `Room should have exactly ${count} audience card(s)`).toHaveCount(count);
});

Then('I close the room chat', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;
    const lookerRoomPage = new LookerRoomPage(activePage);
    await lookerRoomPage.closeRoomChat();
});

Then('I should see the room topic {string} has {int} total users in the Live section', async ({ page, shContext }, topic: string, count: number) => {
    const activePage = shContext.currentPage || page;
    const lookerRoomPage = new LookerRoomPage(activePage);

    const actualTopic = shContext.lastCreatedRoomTopic && shContext.lastCreatedRoomTopic.includes(topic)
        ? shContext.lastCreatedRoomTopic
        : topic;

    const userCountLocator = lookerRoomPage.getRoomUserCount(actualTopic);
    await expect(userCountLocator, `Room "${actualTopic}" should display a total user count of ${count}`).toHaveText(count.toString());
});

When('I click the audience icon to view requests', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;
    const lookerRoomPage = new LookerRoomPage(activePage);
    await lookerRoomPage.clickAudienceIconInRoom();
});

Then('I should see the knock request from fan {string}', async ({ page, shContext }, accountKey: string) => {
    const activePage = shContext.currentPage || page;
    const accountInfo = testAccounts[accountKey];
    if (!accountInfo) throw new Error(`Account ${accountKey} not found in testAccounts.`);

    // The UI might have extra spaces between names (e.g. "Amelia  Huynh"), and we want case-insensitive matching
    const nameRegex = new RegExp(accountInfo.displayName.trim().replace(/\s+/g, '\\s+'), 'i');
    const displayNameNode = activePage.locator('.fullname').filter({ hasText: nameRegex }).first();
    await expect(displayNameNode, `Knock request from fan "${accountInfo.displayName}" should be visible`).toBeVisible({ timeout: 15000 });
});

When('I accept the knock request from fan {string}', async ({ page, shContext }, accountKey: string) => {
    const activePage = shContext.currentPage || page;
    const accountInfo = testAccounts[accountKey];
    if (!accountInfo) throw new Error(`Account ${accountKey} not found in testAccounts.`);

    const nameRegex = new RegExp(accountInfo.displayName.trim().replace(/\s+/g, '\\s+'), 'i');
    // Find the closest flex div containing both the user's name and the Accept button
    const rowLocator = activePage.locator('div').filter({
        has: activePage.locator('.fullname').filter({ hasText: nameRegex })
    }).filter({
        has: activePage.getByRole('button', { name: /Accept/i })
    }).last();

    await rowLocator.getByRole('button', { name: /Accept/i }).first().click();
});

When('I reject the knock request from fan {string}', async ({ page, shContext }, accountKey: string) => {
    const activePage = shContext.currentPage || page;
    const accountInfo = testAccounts[accountKey];
    if (!accountInfo) throw new Error(`Account ${accountKey} not found in testAccounts.`);

    const nameRegex = new RegExp(accountInfo.displayName.trim().replace(/\s+/g, '\\s+'), 'i');
    // Find the closest flex div containing both the user's name and the Reject button
    const rowLocator = activePage.locator('div').filter({
        has: activePage.locator('.fullname').filter({ hasText: nameRegex })
    }).filter({
        has: activePage.getByRole('button', { name: /Reject/i })
    }).last();

    await rowLocator.getByRole('button', { name: /Reject/i }).first().click();
});

Then('I should not see the mic button', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;

    // The mic button is generally depicted containing an SVG with 'mic' or an img src with 'mic' or 'record'
    // Specifically looking for the "record-on" or "record-off" or "mic" icons in the action bar
    const micButton = activePage.locator('.chat-action-btn').filter({
        has: activePage.locator('svg[data-icon*="mic" i], img[src*="mic" i], img[src*="record" i], svg[class*="mic" i]')
    });

    await expect(micButton, 'Mic button should be hidden (unavailable for audience member)').toBeHidden({ timeout: 5000 });
});

Then('I should see the mic button', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;

    const micButton = activePage.locator('.chat-action-btn').filter({
        has: activePage.locator('svg[data-icon*="mic" i], img[src*="mic" i], img[src*="record" i], svg[class*="mic" i]')
    });

    await expect(micButton, 'Mic button should be visible (available for speaker/host)').toBeVisible({ timeout: 15000 });
});

When('I invite the audience member {string} to speak', async ({ page, shContext }, accountKey: string) => {
    const activePage = shContext.currentPage || page;
    const accountInfo = testAccounts[accountKey];
    if (!accountInfo) throw new Error(`Account ${accountKey} not found in testAccounts.`);

    const lookerRoomPage = new LookerRoomPage(activePage);
    await lookerRoomPage.inviteAudienceToSpeak(accountInfo.firstName || '');
});

When('I mute the member {string}', async ({ page, shContext }, accountKey: string) => {
    const activePage = shContext.currentPage || page;
    const accountInfo = testAccounts[accountKey];
    if (!accountInfo) throw new Error(`Account ${accountKey} not found in testAccounts.`);

    const lookerRoomPage = new LookerRoomPage(activePage);
    await lookerRoomPage.muteMember(accountInfo.firstName || '');
});

Then('I should not see the room topic {string} in the Live section', async ({ page, shContext }, topic: string) => {
    const activePage = shContext.currentPage || page;
    const lookerRoomPage = new LookerRoomPage(activePage);

    const actualTopic = shContext.lastCreatedRoomTopic && shContext.lastCreatedRoomTopic.includes(topic)
        ? shContext.lastCreatedRoomTopic
        : topic;

    const roomLocator = lookerRoomPage.getRoomInLiveSection(actualTopic);
    await expect(roomLocator, `Room with topic "${actualTopic}" should no longer be visible in the Live section`).toBeHidden({ timeout: 10000 });
});

When('I click the room topic {string} in the Upcoming section', async ({ page, shContext }, topic: string) => {
    const activePage = shContext.currentPage || page;
    const lookerRoomPage = new LookerRoomPage(activePage);

    const actualTopic = shContext.lastCreatedRoomTopic && shContext.lastCreatedRoomTopic.includes(topic)
        ? shContext.lastCreatedRoomTopic
        : topic;

    const room = lookerRoomPage.getRoomInUpcomingSection(actualTopic);
    await room.click();
});

// =============================================================================
// CO-HOST TAKEOVER (RBS-536)
// =============================================================================

When('I create a new takeover room inviting fan {string}', async ({ page, shContext }, accountId: string) => {
    const activePage = shContext.currentPage || page;
    const lookerRoomPage = new LookerRoomPage(activePage);
    const invitedAccount = getTestAccount(accountId);

    const timestamp = new Date().toISOString().replace(/[-:T.]/g, '').slice(4, 14);
    const topic = `RBS-536 Host Takeover ${timestamp}`;
    shContext.lastCreatedRoomTopic = topic;

    await lookerRoomPage.createOpenRoomInvitingMember(topic, invitedAccount.displayName);
});

When('I create a new open room for the takeover test', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;
    const lookerRoomPage = new LookerRoomPage(activePage);

    const timestamp = new Date().toISOString().replace(/[-:T.]/g, '').slice(4, 14);
    const topic = `RBS-536 Sole Host ${timestamp}`;
    shContext.lastCreatedRoomTopic = topic;

    await lookerRoomPage.createOpenRoom(topic);
});

When('I open the created live room', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;
    const lookerRoomPage = new LookerRoomPage(activePage);

    if (!shContext.lastCreatedRoomTopic) throw new Error('No room topic stored in context.');
    await lookerRoomPage.openLiveRoom(shContext.lastCreatedRoomTopic);
});

When('I accept the live room invitation for the created room', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;
    const lookerRoomPage = new LookerRoomPage(activePage);

    if (!shContext.lastCreatedRoomTopic) throw new Error('No room topic stored in context.');
    await lookerRoomPage.acceptRoomInvitation(shContext.lastCreatedRoomTopic);
});

Then('I should join the created room as audience', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;
    const lookerRoomPage = new LookerRoomPage(activePage);
    const currentAccount = shContext.currentAccount;

    if (!currentAccount) throw new Error('No current account set in context.');
    await lookerRoomPage.expectAudienceMember(currentAccount.displayName);
});

When('I promote fan {string} from the audience', async ({ page, shContext }, accountId: string) => {
    const activePage = shContext.currentPage || page;
    const lookerRoomPage = new LookerRoomPage(activePage);
    const account = getTestAccount(accountId);

    await lookerRoomPage.inviteAudienceToHost(account.firstName || account.displayName);
});

Then('I should receive and accept the co-host invitation', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;
    const lookerRoomPage = new LookerRoomPage(activePage);

    await lookerRoomPage.acceptPromotionRequest();
});

Then('I should be listed as a host in the created room as fan {string}', async ({ page, shContext }, accountId: string) => {
    const activePage = shContext.currentPage || page;
    const lookerRoomPage = new LookerRoomPage(activePage);
    const account = getTestAccount(accountId);

    await lookerRoomPage.expectPromotedHost(account.displayName, 2);
});

When('I leave the created room as the original host', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;
    const lookerRoomPage = new LookerRoomPage(activePage);

    await lookerRoomPage.leaveRoomExpectingTakeover();
});

When('I leave the created room as the sole host', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;
    const lookerRoomPage = new LookerRoomPage(activePage);

    await lookerRoomPage.leaveRoomAsSoleHost();
});

Then('fan {string} should remain in the created room as the only host', async ({ page, shContext }, accountId: string) => {
    const activePage = shContext.currentPage || page;
    const lookerRoomPage = new LookerRoomPage(activePage);
    const account = getTestAccount(accountId);

    await lookerRoomPage.expectRoomContinuesWithSingleHost(account.displayName);
});
