import { Given, When, Then } from '../../fixtures';
import { expect } from '@playwright/test';
import { DiscoveryAndNotificationsPage } from '../../pages/backchat/DiscoveryAndNotificationsPage';
import { testAccounts } from '../../test-accounts';

When('I go to Backchat and capture the live rooms API response', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;

    // Set up interception BEFORE navigating
    const responsePromise = activePage.waitForResponse(
        (response: any) => response.url().includes('/api/backchat-rooms/') && response.url().includes('status=live') && response.status() === 200,
        { timeout: 15000 }
    );

    // Use direct navigation
    await activePage.goto('/en/backchat');

    // Wait for the room list to load
    const response = await responsePromise;
    const body = await response.json();

    // Wait for page to be loaded
    await activePage.waitForLoadState('load');

    // Also wait for the common application spinner to disappear if it exists
    const spinner = activePage.locator('.ngx-spinner-overlay, ngx-spinner');
    if (await spinner.isVisible({ timeout: 2000 }).catch(() => false)) {
        await spinner.waitFor({ state: 'hidden', timeout: 30000 });
    }

    // Store for later
    shContext.capturedRoomsApiResponse = body.data;
});

When('I search for an existing live room from the API capture', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;
    const discoveryPage = new DiscoveryAndNotificationsPage(activePage);

    // Select the first room from the captured API response
    const results = shContext.capturedRoomsApiResponse?.results;
    if (!results || results.length === 0) {
        throw new Error('No live rooms were found in the initial API response to search for.');
    }

    const targetRoom = results[0];
    const targetTopic = targetRoom.topic;

    shContext.lastSearchedTopic = targetTopic; // Save what we searched for

    // Open search and intercept the subsequent API call
    await discoveryPage.clickSearchIcon();

    const searchResponsePromise = activePage.waitForResponse(
        (response: any) => {
            const url = response.url();
            return url.includes('/api/backchat-rooms/') &&
                url.includes('status=live') &&
                url.includes(`search=${encodeURIComponent(targetTopic)}`) &&
                response.status() === 200;
        },
        { timeout: 15000 }
    );

    await discoveryPage.fillSearch(targetTopic);

    const response = await searchResponsePromise;
    const body = await response.json();

    shContext.capturedRoomsApiResponse = body.data;
});

Then('the search API response should only contain rooms matching the searched topic', async ({ shContext }) => {
    const searchResponse = shContext.capturedRoomsApiResponse;
    const searchedTopic = shContext.lastSearchedTopic;

    expect(searchResponse, 'Search API response data should be captured in shContext').toBeDefined();
    expect(searchedTopic, 'The topic used for searching should be stored in shContext').toBeDefined();

    const results: any[] = searchResponse.results;

    // If the API returns rooms, every single room should have a topic that partially matches what we searched for
    const regex = new RegExp((searchedTopic || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');

    for (const room of results) {
        expect(room.topic, `Room ID ${room.id} topic "${room.topic}" did not match search query "${searchedTopic}"`).toMatch(regex);
    }
});

Then('the UI should display exactly the rooms returned by the search API', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;

    const searchResponse = shContext.capturedRoomsApiResponse;
    const results: any[] = searchResponse?.results || [];

    // Wait a brief moment for UI to update (debounce + re-render)
    await activePage.waitForTimeout(15000);

    // Filter the section by its header text
    const discoveryPage = new DiscoveryAndNotificationsPage(activePage);
    const section = discoveryPage.liveLockerRoomsSection;

    // Locate room cards using stable Tailwind classes found in RoomItem.tsx
    const roomCards = section.locator('.border-violet-350.text-white.cursor-pointer');

    // Verify each room topic from the API exists in the UI
    for (const room of results) {
        // Room topic is in a paragraph with font-medium
        const topicRegex = new RegExp(`^${room.topic.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
        const roomCard = roomCards.filter({ has: activePage.locator('p', { hasText: topicRegex }) });

        await expect(roomCard.first(), `Room with topic "${room.topic}" should be visible in the UI`).toBeVisible({ timeout: 5000 });
    }
});

When('I cleared the search bar', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;
    const discoveryPage = new DiscoveryAndNotificationsPage(activePage);

    await discoveryPage.clearSearch();
    await activePage.waitForTimeout(5000);
});

When('I filter live locker rooms by {string}', async ({ page, shContext }, optionText) => {
    const activePage = shContext.currentPage || page;
    const discoveryPage = new DiscoveryAndNotificationsPage(activePage);

    // Set up interception for the filter request
    const filterResponsePromise = activePage.waitForResponse(
        (response: any) => response.url().includes('/api/backchat-rooms/') && response.url().includes('status=live') && response.url().includes('type=open'),
        { timeout: 15000 }
    );

    await discoveryPage.filterIconBtn.click();
    await discoveryPage.popoverOption(optionText).click();

    const response = await filterResponsePromise;
    const body = await response.json();
    shContext.capturedRoomsApiResponse = body.data;
});

Then('the filter API response should only contain {string} rooms', async ({ shContext }, roomType) => {
    const results: any[] = shContext.capturedRoomsApiResponse?.results || [];
    expect(results.length, 'API should return at least one room for verification').toBeGreaterThan(0);

    for (const room of results) {
        expect(room.is_open_room, `Room ID ${room.id} should be ${roomType}`).toBe(roomType === 'open');
    }
});

Then('the UI should only display {string} rooms', async ({ page, shContext }, roomType) => {
    const activePage = shContext.currentPage || page;
    const discoveryPage = new DiscoveryAndNotificationsPage(activePage);
    await activePage.waitForTimeout(15000); // Wait for re-render

    const section = discoveryPage.liveLockerRoomsSection;
    const roomCards = section.locator('.border-violet-350.text-white.cursor-pointer');

    const results: any[] = shContext.capturedRoomsApiResponse?.results || [];
    const count = await roomCards.count();

    // Explicitly check for count match to avoid nth(X) failures with vague errors
    expect(count, `UI should show ${results.length} rooms (from API), but found ${count} matching cards in the section`).toBe(results.length);

    for (let i = 0; i < count; i++) {
        const statusText = roomType === 'open' ? /Open room/i : /Locked room/i;
        await expect(roomCards.nth(i), `Room card at index ${i} should match status "${roomType}"`).toContainText(statusText);
    }
});

When('I sort live locker rooms by {string}', async ({ page, shContext }, optionText) => {
    const activePage = shContext.currentPage || page;
    const discoveryPage = new DiscoveryAndNotificationsPage(activePage);

    // Set up interception for the sort request (ordering=-total_members)
    const sortResponsePromise = activePage.waitForResponse(
        (response: any) => response.url().includes('/api/backchat-rooms/') && response.url().includes('ordering=-total_members'),
        { timeout: 15000 }
    );

    await discoveryPage.sortIconBtn.click();
    await discoveryPage.popoverOption(optionText).click();

    const response = await sortResponsePromise;
    const body = await response.json();
    shContext.capturedRoomsApiResponse = body.data;
});

Then('the UI should display rooms sorted by audience count', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;
    const results: any[] = shContext.capturedRoomsApiResponse?.results || [];
    await activePage.waitForTimeout(15000);

    const discoveryPage = new DiscoveryAndNotificationsPage(activePage);
    const section = discoveryPage.liveLockerRoomsSection;
    const roomCards = section.locator('.border-violet-350.text-white.cursor-pointer');

    // Verify top rooms to confirm sort order
    const checkCount = Math.min(results.length, 10);
    for (let i = 0; i < checkCount; i++) {
        const expectedTopic = results[i].topic;
        const topicRegex = new RegExp(`^${expectedTopic.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
        await expect(roomCards.nth(i).locator('p.font-medium').first(), `Room at index ${i} should have topic "${expectedTopic}" following sort order`).toHaveText(topicRegex);
    }
});

When('I invite the member {string} to the room', async ({ page, shContext }, accountKey: string) => {
    const activePage = shContext.currentPage || page;
    const discoveryPage = new DiscoveryAndNotificationsPage(activePage);
    const account = testAccounts[accountKey];
    if (!account) throw new Error(`Account ${accountKey} not found`);

    await discoveryPage.memberSearchInput.fill(account.displayName);
    // Wait for the AutoComplete dropdown and select the member
    const option = activePage.locator('.ant-select-item-option-content').filter({ hasText: account.displayName }).first();
    await option.waitFor({ state: 'visible', timeout: 5000 });
    await option.click();
});

Then('I should see the invitation notification for a live room', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;
    const discoveryPage = new DiscoveryAndNotificationsPage(activePage);

    // Verify the specific notification toast is visible
    await expect(discoveryPage.invitationToast, 'In-app invitation notification toast should be visible').toBeVisible({ timeout: 20000 });
});

When('I click on the invitation notification', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;
    const discoveryPage = new DiscoveryAndNotificationsPage(activePage);
    await discoveryPage.clickInvitationToast();
});

Then('I should see the invitation popup with room topic {string}', async ({ page, shContext }, expectedTopic) => {
    const activePage = shContext.currentPage || page;
    const discoveryPage = new DiscoveryAndNotificationsPage(activePage);
    await expect(discoveryPage.invitationPopup, 'Invitation details popup should be visible').toBeVisible({ timeout: 10000 });
    await expect(discoveryPage.invitationRoomTopic, `Invitation popup should display the correct room topic: "${expectedTopic}"`).toHaveText(new RegExp(expectedTopic, 'i'));
});

When('I toggle the reminder for the room {string}', async ({ page, shContext }, topic: string) => {
    const activePage = shContext.currentPage || page;
    const discoveryPage = new DiscoveryAndNotificationsPage(activePage);

    // Dynamic topic check handling "Auto Upcoming Room"
    const actualTopic = shContext.lastCreatedRoomTopic && shContext.lastCreatedRoomTopic.includes(topic)
        ? shContext.lastCreatedRoomTopic
        : topic;

    await discoveryPage.triggerRoomReminder(actualTopic);
});

Then('I should see the reminder notification that the room has moved to live', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;
    const discoveryPage = new DiscoveryAndNotificationsPage(activePage);

    // Poll every 1 second to catch short-lived toasts and prevent websocket disconnects
    const timeout = 210000; // 3.5 minutes
    const interval = 1000; // 1 second
    const endTime = Date.now() + timeout;
    let isVisible = false;
    let lastToastText = "";

    while (Date.now() < endTime) {
        // Look for ANY toast to see if the text differs from what we expect
        const anyToast = activePage.locator('.ant-notification-notice, .ant-message-notice-content, .Toastify__toast').first();
        if (await anyToast.isVisible().catch(() => false)) {
             lastToastText = await anyToast.innerText();
             if (lastToastText.match(/LIVE NOW|STARTING NOW|Locker room is live/i)) {
                 isVisible = true;
                 break;
             }
        }
        // Move mouse to keep session alive
        await activePage.mouse.move(Math.random() * 500, Math.random() * 500).catch(() => {});
        await activePage.waitForTimeout(interval);
    }

    if (!isVisible) {
        throw new Error(`Timeout waiting for reminder notification. Last toast seen: "${lastToastText}"`);
    }
});

Then('I should not see the reminder notification that the room has moved to live in the next {int} minutes', async ({ page, shContext }, minutes: number) => {
    const activePage = shContext.currentPage || page;
    const discoveryPage = new DiscoveryAndNotificationsPage(activePage);

    // Continuous check for absence over the duration
    const endTime = Date.now() + minutes * 60000;
    while (Date.now() < endTime) {
        // We use isVisible() which returns a boolean immediately
        const isVisible = await discoveryPage.liveReminderToast.isVisible();
        if (isVisible) {
            throw new Error(`The reminder notification appeared within the ${minutes} minute(s) wait time, but it should not have appeared.`);
        }
        // Poll every 2 seconds to ensure we don't miss short-lived 3s-5s toasts
        await activePage.waitForTimeout(2000);
    }
});
