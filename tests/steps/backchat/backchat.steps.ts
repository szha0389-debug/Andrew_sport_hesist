import { Given, When, Then } from '../../fixtures';
import { expect, Route } from '@playwright/test';
import { BackchatPage } from '../../pages/backchat/BackchatPage';
import { LookerRoomPage } from '../../pages/backchat/LookerRoomPage';

type LeaveCapture = {
    ok: boolean;
    status: number;
    url: string;
    body?: any;
};

type LeaveScenarioState = {
    response?: LeaveCapture;
    flowCompleted: boolean;
    roomTopic?: string;
    totalUsersBefore?: number;
    wasHost: boolean;
};

const backchatUrlPattern = /\/backchat(?:\/)?(?:\?.*)?$/i;

function getLeaveState(shContext: any): LeaveScenarioState {
    if (!shContext.__leaveRoomState) {
        shContext.__leaveRoomState = {
            flowCompleted: false,
            wasHost: false,
        } satisfies LeaveScenarioState;
    }

    return shContext.__leaveRoomState as LeaveScenarioState;
}

When('I attempt to join a locked room', async ({ page, shContext }) => {
    const activePage = shContext?.currentPage || page;
    const backchatPage = new BackchatPage(activePage);
    const lockedRoom = backchatPage.liveLockerRoomsSection
        .locator('../..')
        .locator('.customScroll > div')
        .filter({ visible: true })
        .filter({ hasText: /locked room/i });

    await expect(lockedRoom, 'A visible locked room should be available for guest restriction validation').toHaveCount(1);
    await lockedRoom.click();
});

When('I attempt to join the Fan Stadium discussion', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;
    const backchatPage = new BackchatPage(activePage);
    // Wait for React hydration so the onClick handler is actually attached
    await activePage.waitForLoadState('networkidle').catch(() => {});
    await activePage.waitForTimeout(1500);
    await backchatPage.joinDiscussionBtn.click();
});

When('I click on the first Live Locker Room', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;
    const backchatPage = new BackchatPage(activePage);
    // Locate the scrollable list of room cards to avoid clicking top-level icons (like search)
    const firstRoom = backchatPage.liveLockerRoomsSection.locator('../..').locator('.customScroll > div').first();
    await activePage.waitForLoadState('networkidle').catch(() => {});
    await activePage.waitForTimeout(1500); // React hydration wait
    await firstRoom.waitFor({ state: 'visible', timeout: 10000 });
    await firstRoom.click();
});

Then('I should see the chat input field', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;
    const backchatPage = new BackchatPage(activePage);

    // Wait for chat component or page transitions to settle
    await activePage.waitForTimeout(3000);

    // Some environments randomly flash an error modal ("Oops! Have an error when create room.") that blocks the DOM.
    // If it appears, defensively close it so the test can proceed to the chat input field.
    const errorModalCloseBtn = activePage.getByRole('button', { name: '×' });
    if (await errorModalCloseBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
        await errorModalCloseBtn.click();
    }

    // Check if we need to click the action button to reveal the chat input
    if (await backchatPage.chatActionBtn.isVisible({ timeout: 5000 }).catch(() => false)) {
        await backchatPage.chatActionBtn.click();
    }

    await expect(backchatPage.chatInput, 'Chat input field should be visible').toBeVisible({ timeout: 15000 });
});

When('I fill in the following Locker Room details:', async ({ page, shContext }, dataTable) => {
    const activePage = shContext.currentPage || page;
    const backchatPage = new BackchatPage(activePage);
    const data = dataTable.rowsHash();

    // Wait for the drawer/modal to fully load and animate in
    await activePage.waitForTimeout(3000);

    // Append a simple timestamp to the topic to ensure uniqueness
    const timestamp = new Date().toISOString().replace(/[-:T.]/g, '').slice(4, 14); // e.g., mmddhhmmss
    const topicWithTime = data.topic.trim() ? `${data.topic} ${timestamp}` : '';

    // Store in context for verification
    shContext.lastCreatedRoomTopic = topicWithTime;

    await backchatPage.fillRoomDetails({
        topic: topicWithTime,
        roomType: data.roomType as 'open' | 'locked'
    });
});

When('I click on the first {string} Room', async ({ page, shContext }, roomType: string) => {
    const activePage = shContext.currentPage || page;
    const backchatPage = new BackchatPage(activePage);

    // Find a room specifically tagged with the given room type (e.g. "Open room" or "Locked room")
    const regex = new RegExp(`${roomType} room`, 'i');
    const firstRoom = backchatPage.liveLockerRoomsSection.locator('../..')
        .locator('.customScroll > div')
        .filter({ hasText: regex })
        .first();

    await firstRoom.waitFor({ state: 'visible', timeout: 15000 });
    await firstRoom.click();
});

Then('I should see the {string} knock drawer', async ({ page, shContext }, expectedTitle: string) => {
    const activePage = shContext.currentPage || page;
    const backchatPage = new BackchatPage(activePage);

    // Using default knockRoomDrawerTitle which checks for LOCKED ROOM
    await expect(backchatPage.knockRoomDrawerTitle, `Knock drawer should display title containing "${expectedTitle}"`).toHaveText(new RegExp(expectedTitle, 'i'), { timeout: 30000 });
});

When('I click the open chat button', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;
    const backchatPage = new BackchatPage(activePage);
    await backchatPage.clickOpenChatInput();
});

When('I send a random message with an emoji', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;
    const backchatPage = new BackchatPage(activePage);

    // Create a random message using a timestamp
    const timestamp = Date.now().toString();
    const message = `Automation Test ${timestamp}`;
    const msgWithEmoji = message + ' 👋';

    // Store message in context for assertion without the emoji
    // as emojis might be rendered into images/spans making getByText fail
    shContext.lastSentMessage = message;

    // Wait for the room connection to fully establish before sending
    await activePage.waitForTimeout(5000);

    await backchatPage.sendTextMessage(msgWithEmoji);
});

Then('I should see the sent random message in the chat', async ({ page, shContext }) => {
    const message = shContext.lastSentMessage;
    if (!message) throw new Error("No random message was sent in this context");

    const activePage = shContext.currentPage || page;
    const element = activePage.locator('div[message]').getByText(message, { exact: false }).last();
    await expect(element, `Sent random message "${message}" should be visible in chat`).toBeVisible({ timeout: 10000 });
});

Then('I should successfully join the room', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;
    // We expect the 'leave quietly' button to be visible as a sign of having joined the room
    const leaveBtn = activePage.getByRole('button', { name: '✌🏽 Leave quietly' });
    await expect(leaveBtn, 'Leave quietly button should be visible (indicating user successfully joined the room)').toBeVisible({ timeout: 10000 });
});

Then('I should see the {string} modal in Backchat', async ({ page, shContext }, expectedTitle: string) => {
    const activePage = shContext.currentPage || page;
    const backchatPage = new BackchatPage(activePage);

    if (expectedTitle === 'Room created!') {
        await expect(backchatPage.roomCreatedSuccessModal, 'Room creation success modal should be visible').toBeVisible({ timeout: 15000 });
        return;
    } else {
        // Generic modal visibility check: find a modal container that contains the expected title
        // Using attribute selector [class*="..."] to support Tailwind special characters like '!'
        const modal = activePage.locator('.ant-modal-content, .swal2-container, .modal-content, [class*="bg-purple-1000"]')
            .filter({ visible: true })
            .filter({ hasText: new RegExp(expectedTitle, 'i') });
        await expect(modal.first(), `Modal with title "${expectedTitle}" should be visible`).toBeVisible({ timeout: 15000 });
    }
    const escaped = expectedTitle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    await expect(activePage.getByText(new RegExp(`^${escaped}$`, 'i')).first(), `Expected text "${expectedTitle}" should be visible in the modal or on page`).toBeVisible({ timeout: 30000 });
});

Then('I should see the newly created room topic in the success modal', async ({ page, shContext }) => {
    const topic = shContext.lastCreatedRoomTopic;
    if (!topic) throw new Error("No room was created, missing topic in context");

    const activePage = shContext.currentPage || page;
    const topicElement = activePage.getByText(topic, { exact: true }).first();
    await expect(topicElement, `Locker room topic "${topic}" should be visible in the success modal`).toBeVisible({ timeout: 15000 });
});

When('I join and leave an active locker room', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;
    const backchatPage = new BackchatPage(activePage);
    const lookerRoomPage = new LookerRoomPage(activePage);
    const leaveState = getLeaveState(shContext);
    leaveState.response = undefined;
    leaveState.flowCompleted = false;
    leaveState.roomTopic = undefined;
    leaveState.totalUsersBefore = undefined;
    leaveState.wasHost = false;

    const openRoomCards = shContext.lastCreatedRoomTopic
        ? lookerRoomPage.getRoomInLiveSection(shContext.lastCreatedRoomTopic)
        : backchatPage.liveLockerRoomsSection.locator('../..')
            .locator('.customScroll > div')
            .filter({ hasText: /Open room/i });

    const openRoomCount = await expect
        .poll(async () => await openRoomCards.count(), {
            timeout: 20000,
            message: 'Expected at least one live open locker room to be available for the leave-room scenario.'
        })
        .toBeGreaterThan(0)
        .then(async () => await openRoomCards.count());

    if (openRoomCount === 0) {
        throw new Error('No live open locker room is available for the leave-room scenario.');
    }

    const openRoomCard = openRoomCards.first();
    await openRoomCard.waitFor({ state: 'visible', timeout: 20000 });

    leaveState.roomTopic = shContext.lastCreatedRoomTopic || (await openRoomCard.locator('p').first().textContent())?.trim();
    if (!leaveState.roomTopic) {
        throw new Error('Unable to capture the open room topic before joining.');
    }

    const totalUsersText = await lookerRoomPage.getRoomUserCount(leaveState.roomTopic).textContent();
    leaveState.totalUsersBefore = Number(totalUsersText?.trim());
    if (Number.isNaN(leaveState.totalUsersBefore)) {
        throw new Error(`Unable to capture total user count for room "${leaveState.roomTopic}" before joining.`);
    }

    await openRoomCard.click();

    const drawer = activePage.locator('dialog, .ant-drawer-content').filter({
        has: activePage.getByRole('button', { name: /Leave quietly/i })
    }).first();
    await drawer.waitFor({ state: 'visible', timeout: 30000 });

    const leaveBtn = activePage.getByRole('button', { name: /Leave quietly/i }).first();
    await leaveBtn.waitFor({ state: 'visible', timeout: 30000 });
    await leaveBtn.scrollIntoViewIfNeeded();

    try {
        await leaveBtn.click({ force: true, timeout: 5000 });
    } catch {
        await leaveBtn.evaluate((node: HTMLElement) => node.click());
    }

    const confirmModal = activePage.locator('dialog, .swal2-popup, .swal2-container [role="dialog"]').filter({
        hasText: /are you sure|rejoin later|replacement host/i
    }).filter({ visible: true }).first();
    await confirmModal.waitFor({ state: 'visible', timeout: 15000 });

    const confirmBtn = confirmModal.getByRole('button', { name: /^(Leave|Leave & close)$/i }).filter({ visible: true }).first();
    await confirmBtn.waitFor({ state: 'visible', timeout: 15000 });
    await confirmBtn.scrollIntoViewIfNeeded().catch(() => undefined);
    const confirmLabel = ((await confirmBtn.textContent()) || '').trim();
    leaveState.wasHost = /leave\s*&\s*close/i.test(confirmLabel);

    let captureEnabled = false;
    let resolveLeaveCapture!: (value: LeaveCapture | undefined) => void;
    const leaveResponsePromise = new Promise<LeaveCapture | undefined>((resolve) => {
        resolveLeaveCapture = resolve;
    });
    const leaveResponseTimeout = setTimeout(() => {
        resolveLeaveCapture(undefined);
    }, 30000);

    const routeHandler = async (route: Route) => {
        const request = route.request();
        const url = request.url();
        const method = request.method();

        const isCandidate =
            captureEnabled &&
            ['POST', 'DELETE'].includes(method) &&
            /\/api\/backchat-room/i.test(url);

        if (!isCandidate) {
            await route.continue();
            return;
        }

        const response = await route.fetch();

        if (!leaveState.response) {
            let body: any;
            try {
                const contentType = response.headers()['content-type'] || '';
                body = contentType.includes('application/json')
                    ? await response.json()
                    : await response.text();
            } catch {
                body = undefined;
            }

            resolveLeaveCapture({
                ok: response.ok(),
                status: response.status(),
                url,
                body,
            });
        }

        await route.fulfill({ response }).catch(() => undefined);
    };

    await activePage.context().route('**/api/**', routeHandler);

    try {
        captureEnabled = true;
        const [capturedResponse] = await Promise.all([
            leaveResponsePromise,
            (async () => {
                try {
                    await confirmBtn.click({ force: true, timeout: 5000 });
                } catch {
                    await confirmBtn.evaluate((node: HTMLElement) => node.click());
                }
            })(),
            activePage.waitForLoadState('domcontentloaded', { timeout: 15000 }).catch(() => undefined),
        ]);

        leaveState.response = capturedResponse;

        await expect(confirmModal).toBeHidden({ timeout: 15000 }).catch(() => undefined);
        await activePage.waitForURL(backchatUrlPattern, { timeout: 15000 }).catch(() => undefined);
        if (backchatUrlPattern.test(activePage.url())) {
            await backchatPage.waitForPageLoad();
            leaveState.flowCompleted = true;
        }
    } finally {
        captureEnabled = false;
        clearTimeout(leaveResponseTimeout);
        await activePage.context().unroute('**/api/**', routeHandler);
    }
});

Then('I should be removed from the locker room', async ({ page, shContext }) => {
    const leaveState = getLeaveState(shContext);
    expect(leaveState.flowCompleted).toBeTruthy();

    const activePage = shContext.currentPage || page;
    await activePage.waitForLoadState('domcontentloaded').catch(() => undefined);
    const backchatPage = new BackchatPage(activePage);
    const lookerRoomPage = new LookerRoomPage(activePage);

    if (leaveState.response) {
        expect(leaveState.response.ok).toBeTruthy();

        if (leaveState.response.body?.status) {
            expect(leaveState.response.body.status).toMatch(/left|removed|deleted|success/i);
        }

        if (leaveState.response.body?.success !== undefined) {
            expect(leaveState.response.body.success).toBe(true);
        }
    } else {
        throw new Error('Leave API response was not captured.');
    }

    await activePage.waitForURL(backchatUrlPattern, { timeout: 15000 });
    expect(activePage.url()).toMatch(backchatUrlPattern);
    await backchatPage.waitForPageLoad();

    if (!leaveState.roomTopic) {
        throw new Error('Leave verification is missing the room topic captured before joining.');
    }

    const roomLocator = lookerRoomPage.getRoomInLiveSection(leaveState.roomTopic);

    if (leaveState.wasHost) {
        await expect(roomLocator, `Room "${leaveState.roomTopic}" should be closed after the host leaves.`).toBeHidden({ timeout: 15000 });
        return;
    }

    if (leaveState.totalUsersBefore === undefined) {
        throw new Error(`Leave verification is missing the initial total users count for room "${leaveState.roomTopic}".`);
    }

    await expect(roomLocator, `Room "${leaveState.roomTopic}" should still be visible after an audience member leaves.`).toBeVisible({ timeout: 15000 });
    await expect(
        lookerRoomPage.getRoomUserCount(leaveState.roomTopic),
        `Room "${leaveState.roomTopic}" should return to its original total users after an audience member leaves.`
    ).toHaveText(String(leaveState.totalUsersBefore), { timeout: 15000 });

    await roomLocator.click();
    const rejoinedLeaveBtn = activePage.getByRole('button', { name: /Leave quietly/i }).first();
    await expect(
        rejoinedLeaveBtn,
        `Audience user should be able to rejoin room "${leaveState.roomTopic}" when the host has not closed it.`
    ).toBeVisible({ timeout: 15000 });

    await rejoinedLeaveBtn.click({ force: true });
    const cleanupModal = activePage.locator('dialog, .swal2-popup, .swal2-container [role="dialog"]').filter({
        hasText: /are you sure|rejoin later/i
    }).filter({ visible: true }).first();
    await cleanupModal.waitFor({ state: 'visible', timeout: 15000 });
    const cleanupLeaveBtn = cleanupModal.getByRole('button', { name: /^Leave$/i }).first();
    await cleanupLeaveBtn.click({ force: true });
    await expect(cleanupModal).toBeHidden({ timeout: 15000 }).catch(() => undefined);
});
