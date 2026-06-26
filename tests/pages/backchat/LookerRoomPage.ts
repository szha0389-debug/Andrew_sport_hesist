import { Page, Locator, expect } from '@playwright/test';
import { BackchatPage } from './BackchatPage';

function escapeRegex(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export class LookerRoomPage extends BackchatPage {
    readonly memberSearchInput: Locator;
    readonly roomInvitationToast: Locator;
    readonly roomInvitationPopup: Locator;
    readonly leaveQuietlyButton: Locator;
    readonly roomCreationError: Locator;
    readonly liveLockerRoomsPanel: Locator;
    readonly liveLockerRoomsViewAllButton: Locator;
    readonly liveLockerRoomsDrawer: Locator;

    constructor(page: Page) {
        super(page);

        this.memberSearchInput = page.getByPlaceholder(/Search people/i).first();
        this.roomInvitationToast = page.locator('.ant-notification-notice')
            .filter({ hasText: /HAS INVITED YOU TO A .* ROOM SESSION STARTING NOW/i })
            .first();
        this.roomInvitationPopup = page.locator('.ant-modal-content')
            .filter({ hasText: /INVITE|Invitation/i })
            .last();
        this.leaveQuietlyButton = page.getByRole('button', { name: /Leave quietly/i }).first();
        this.roomCreationError = page.getByText(/Oops!|Have an error when create room\./i).first();
        this.liveLockerRoomsPanel = page.locator('div').filter({
            has: page.getByRole('heading', { name: /Live Locker Rooms/i })
        }).first();
        this.liveLockerRoomsViewAllButton = this.liveLockerRoomsPanel.getByRole('button', { name: /View All/i }).first();
        this.liveLockerRoomsDrawer = page.locator('div').filter({
            has: page.getByRole('heading', { name: /^LIVE LOCKER ROOMS$/i })
        }).last();
    }

    async fillRoomDetails(options: {
        topic?: string;
        date?: string;
        time?: string;
        roomType?: 'open' | 'locked';
        inviteLater?: boolean;
    }) {
        if (options.topic !== undefined) {
            await this.topicInput.fill(options.topic);
        }

        if (options.date !== undefined) {
            await this.dateInput.click();
            await this.dateInput.clear();
            await this.dateInput.fill(options.date);
            // Remove Enter key as it might submit the form prematurely
            await this.page.keyboard.press('Tab'); 
        }

        if (options.time !== undefined) {
            await this.selectTimeFromPicker(options.time);
        }

        if (options.roomType === 'open') {
            await this.openRoomOption.click();
        } else if (options.roomType === 'locked') {
            await this.lockedRoomOption.click();
        }

        if (options.inviteLater === true) {
            if (await this.inviteLaterCheckbox.isVisible()) {
                const isChecked = await this.inviteLaterCheckbox.isChecked();
                if (!isChecked) {
                    await this.inviteLaterCheckbox.check({ force: true });
                }
            }
        }
    }

    async selectTimeFromPicker(timeStr: string) {
        // Example timeStr: "04:19 PM"
        const periodMatch = timeStr.match(/(AM|PM)$/i);
        const period = periodMatch ? periodMatch[0].toUpperCase() : 'AM';
        const timePart = timeStr.replace(/(AM|PM)$/i, '').trim();
        const [hour, minute] = timePart.split(':');

        await this.timeInput.click();
        
        const pickerHeader = this.page.getByText('Select time', { exact: false }).first();
        await pickerHeader.waitFor({ state: 'visible', timeout: 5000 });

        // Use the specific bg-purple-950 container from the HTML snippet
        const pickerContainer = this.page.locator('div.bg-purple-950').filter({ has: this.page.getByText('Select time', { exact: false }) }).last();
        
        // Fill Hour and Minute using the exact name attributes
        await pickerContainer.locator('input[name="hour"]').fill(hour);
        await pickerContainer.locator('input[name="minute"]').fill(minute);

        // Select AM/PM - The container has class ml-3
        const amPmContainer = pickerContainer.locator('div.ml-3').filter({ hasText: /AM|PM/i }).last();
        await amPmContainer.getByText(period, { exact: true }).click({ force: true });

        // Click Set time button
        const setTimeBtn = pickerContainer.getByRole('button', { name: /Set time/i });
        await setTimeBtn.click();
        
        await expect(pickerHeader).not.toBeVisible();
    }

    getRoomInUpcomingSection(topic: string): Locator {
        const topicRegex = new RegExp(`^${escapeRegex(topic)}$`, 'i');
        const column = this.page.locator('div').filter({ has: this.upcomingLockerRoomsSection })
            .filter({ has: this.page.locator('.sc-fmKFGs') }).first();
        return column.locator('.sc-fmKFGs').filter({
            has: this.page.locator('p').filter({ hasText: topicRegex })
        }).first();
    }

    getRoomInLiveSection(topic: string): Locator {
        const topicRegex = new RegExp(`^${escapeRegex(topic)}$`, 'i');
        const column = this.page.locator('div').filter({ has: this.liveLockerRoomsSection })
            .filter({ has: this.page.locator('.sc-fmKFGs') }).first();
        return column.locator('.sc-fmKFGs').filter({
            has: this.page.locator('p').filter({ hasText: topicRegex })
        }).first();
    }

    getHostCards(): Locator {
        // Find the "host" paragraph, then its parent, then the first sibling div with class flex gap-4
        // Based on the user provided HTML structure
        return this.page.locator('p').filter({ hasText: /^host$/i })
            .locator('..').locator('div.flex.gap-4').first()
            .locator('.member-dropdown-trigger');
    }

    getAudienceCards(): Locator {
        // Find the "audience" paragraph, then its parent, then the first sibling div with class flex gap-4
        // Audience section text is usually "audience" (lowercase based on observation or common patterns)
        return this.page.locator('p').filter({ hasText: /^audience$/i })
            .locator('..').locator('div.flex.gap-4').first()
            .locator('.member-dropdown-trigger');
    }

    async closeRoomChat() {
        // Find the container div with the specific width class from user HTML
        const container = this.page.locator('div.w-\\[56px\\]').filter({ has: this.page.locator('svg') });
        // The close button is the second SVG (the 'X')
        const closeBtn = container.locator('svg').nth(1);
        await closeBtn.click();
        
        // Ensure we are back in the stadium view
        await expect(this.fanStadiumTitle).toBeVisible({ timeout: 10000 });
    }

    getRoomUserCount(topic: string): Locator {
        const room = this.getRoomInLiveSection(topic);
        // The total user count is the second numerical value on the card 
        // (the first one is usually the active speaker count or similar).
        return room.locator('div, span, p').filter({ hasText: /^\d+$/ }).last();
    }

    async clickAudienceIconInRoom() {
        // Confirm the room panel is fully open before looking for the knock-requests badge.
        // The "Leave quietly" button is a reliable signal that the room is interactive.
        await this.leaveQuietlyButton.waitFor({ state: 'visible', timeout: 15000 });

        // The audience icon carries an ant-badge notification dot (a <circle> element) when
        // there are pending knock requests.
        const audienceIcon = this.page.locator('.ant-badge svg').filter({ has: this.page.locator('circle') }).first();
        await audienceIcon.waitFor({ state: 'visible', timeout: 15000 });
        await audienceIcon.click();
    }

    async inviteAudienceToSpeak(firstName: string) {
        // Find the audience member card
        const nameRegex = new RegExp(firstName.trim().replace(/\s+/g, '\\s+'), 'i');
        const audienceSection = this.page.locator('p').filter({ hasText: /^audience$/i }).locator('..');
        const memberTrigger = audienceSection.locator('.member-dropdown-trigger').filter({ hasText: nameRegex }).first();
        
        await memberTrigger.waitFor({ state: 'visible', timeout: 15000 });
        await memberTrigger.click();

        // Click the "INVITE TO SPEAK" dropdown menu item
        const dropdownMenu = this.page.locator('.member-dropdown-menu');
        await expect(dropdownMenu).toBeVisible({ timeout: 5000 });
        const inviteBtn = dropdownMenu.getByText(/INVITE TO SPEAK/i).first();
        await inviteBtn.click();
    }

    async muteMember(firstName: string) {
        const nameRegex = new RegExp(firstName.trim().replace(/\s+/g, '\\s+'), 'i');
        const memberTrigger = this.page.locator('.member-dropdown-trigger').filter({ hasText: nameRegex }).first();

        await memberTrigger.waitFor({ state: 'visible', timeout: 15000 });
        await memberTrigger.click();

        const dropdownMenu = this.page.locator('.member-dropdown-menu');
        await expect(dropdownMenu).toBeVisible({ timeout: 5000 });
        const muteBtn = dropdownMenu.getByText(/^mute$/i).first();
        await muteBtn.click();
    }

    memberOption(displayName: string): Locator {
        return this.page.locator('.ant-select-item-option-content')
            .filter({ hasText: new RegExp(escapeRegex(displayName), 'i') })
            .first();
    }

    hostCard(displayName: string): Locator {
        const firstName = displayName.split(' ')[0];
        return this.getHostCards()
            .filter({ hasText: new RegExp(escapeRegex(firstName), 'i') })
            .first();
    }

    audienceCard(displayName: string): Locator {
        const firstName = displayName.split(' ')[0];
        return this.getAudienceCards()
            .filter({ hasText: new RegExp(escapeRegex(firstName), 'i') })
            .first();
    }

    async createOpenRoomInvitingMember(topic: string, memberDisplayName: string) {
        await this.clickNewLockerRoom();
        await this.fillRoomDetails({ topic, roomType: 'open' });

        await this.memberSearchInput.fill(memberDisplayName);
        const option = this.memberOption(memberDisplayName);
        await option.waitFor({ state: 'visible', timeout: 10000 });
        await option.click();

        await this.submitCreateRoom();
        await this.waitForRoomCreated();
        await this.okayBtn.click();
    }

    async createOpenRoom(topic: string) {
        await this.clickNewLockerRoom();
        await this.fillRoomDetails({ topic, roomType: 'open' });

        const createBtn = this.page.getByRole('button', { name: /CREATE ROOM/i }).first();
        await createBtn.waitFor({ state: 'visible' });
        await createBtn.click();

        await this.waitForRoomCreated();
        await this.okayBtn.click();
    }

    async waitForRoomCreated(timeout = 20000) {
        const endTime = Date.now() + timeout;

        while (Date.now() < endTime) {
            if (await this.roomCreatedSuccessModal.isVisible().catch(() => false)) {
                return;
            }

            if (await this.roomCreationError.isVisible().catch(() => false)) {
                throw new Error('Room creation failed with "Oops! Have an error when create room." The third-party room limit is likely full for this environment/account.');
            }

            await this.page.waitForTimeout(250);
        }

        throw new Error('Room creation did not complete within the expected time.');
    }

    async openLiveRoom(topic: string) {
        const room = this.getRoomInLiveSection(topic);
        await expect(room, `Live room "${topic}" should be visible`).toBeVisible({ timeout: 20000 });

        const roomTypeBadge = room.getByText(/^(Open|Locked)\s*room$|^locked_room$|^open_room$/i).first();
        if (await roomTypeBadge.isVisible().catch(() => false)) {
            await roomTypeBadge.click();
        } else {
            await room.click();
        }

        await expect(this.leaveQuietlyButton, 'Room panel should open after clicking the live room').toBeVisible({ timeout: 15000 });
    }

    async acceptRoomInvitation(topic: string) {
        const topicRegex = new RegExp(escapeRegex(topic), 'i');
        const popupForTopic = this.roomInvitationPopup.filter({ hasText: topicRegex }).first();

        if (!await popupForTopic.isVisible().catch(() => false)) {
            if (await this.roomInvitationToast.isVisible({ timeout: 5000 }).catch(() => false)) {
                await this.roomInvitationToast.click();
            } else {
                await this.openInvitationFromViewAll(topic);
            }
        }

        if (await popupForTopic.isVisible({ timeout: 5000 }).catch(() => false)) {
            await popupForTopic.getByRole('button', { name: /Accept/i }).click();
        }

        // Always verify the user has actually entered the room regardless of acceptance path.
        // Accepting a popup closes it but does not always auto-navigate into the room panel.
        if (!await this.leaveQuietlyButton.isVisible({ timeout: 5000 }).catch(() => false)) {
            await this.page.goto('/en/backchat');
            await this.page.waitForLoadState('networkidle');
            await this.openLiveRoom(topic);
        }
    }

    async openInvitationFromViewAll(topic: string) {
        await expect(this.liveLockerRoomsViewAllButton, 'View All button should be visible in Live Locker Rooms').toBeVisible({ timeout: 15000 });
        await this.liveLockerRoomsViewAllButton.click();
        await expect(this.liveLockerRoomsDrawer, 'Live Locker Rooms drawer should be visible after clicking View All').toBeVisible({ timeout: 15000 });

        const invitationLabel = this.page.getByText(/^INVITATIONS?$/i).filter({ visible: true }).last();
        const invitationTab = invitationLabel.locator('xpath=ancestor::div[contains(@class,"cursor-pointer")]').first();
        await expect(invitationTab, 'Invitation tab should be visible after opening Live Locker Rooms view').toBeVisible({ timeout: 15000 });
        
        // Let the drawer sliding animation settle to avoid viewport calculation issues
        await this.page.waitForTimeout(1000); 
        await invitationTab.click({ force: true });

        const topicRegex = new RegExp(`^${escapeRegex(topic)}$`, 'i');
        const invitationTopic = this.page.getByText(topicRegex, { exact: true })
            .filter({ visible: true })
            .last();
        await expect(invitationTopic, `Invitation entry for room "${topic}" should be visible`).toBeVisible({ timeout: 15000 });
        await invitationTopic.scrollIntoViewIfNeeded();
        await invitationTopic.click({ force: true });

        if (await this.leaveQuietlyButton.isVisible({ timeout: 5000 }).catch(() => false)) {
            return;
        }

        const invitationRow = invitationTopic
            .locator('xpath=ancestor::div[contains(@class,"cursor-pointer")][1]')
            .first();

        const acceptButton = invitationRow.getByRole('button', { name: /Accept|Join/i }).first();
        if (await acceptButton.isVisible({ timeout: 3000 }).catch(() => false)) {
            await acceptButton.click();
            return;
        }

        const openRoomBadge = invitationRow.getByText(/^(Open|Locked)\s*room$/i).first();
        if (await openRoomBadge.isVisible({ timeout: 3000 }).catch(() => false)) {
            await openRoomBadge.click({ force: true });
            return;
        }

        if (await invitationRow.isVisible({ timeout: 3000 }).catch(() => false)) {
            await invitationRow.click({ force: true });
            await this.leaveQuietlyButton.isVisible({ timeout: 8000 }).catch(() => {});
            return;
        }

        await invitationTopic.click({ force: true });
        await this.leaveQuietlyButton.isVisible({ timeout: 8000 }).catch(() => {});
    }

    async inviteAudienceToHost(firstName: string) {
        const shortName = firstName.trim().split(/\s+/)[0];
        const nameRegex = new RegExp(escapeRegex(shortName), 'i');
        const audienceSection = this.page.locator('p').filter({ hasText: /^audience$/i }).locator('..');
        const memberTrigger = audienceSection.locator('.member-dropdown-trigger').filter({ hasText: nameRegex }).first();

        await memberTrigger.waitFor({ state: 'visible', timeout: 15000 });
        await memberTrigger.click();

        const dropdownMenu = this.page.locator('.member-dropdown-menu');
        await expect(dropdownMenu, 'Member dropdown menu should be visible').toBeVisible({ timeout: 5000 });
        const inviteBtn = dropdownMenu.getByText(/INVITE AS HOST/i).first();
        await inviteBtn.click();
    }

    async acceptPromotionRequest() {
        const invitationBanner = this.page.getByText(/INVITES YOU TO BE A HOST/i).first();
        await expect(invitationBanner, 'Co-host invitation banner should be visible').toBeVisible({ timeout: 20000 });

        const arrowLink = this.page.getByText(/^→$/).filter({ visible: true }).first();
        if (await arrowLink.isVisible({ timeout: 1000 }).catch(() => false)) {
            await arrowLink.click();
        } else {
            await invitationBanner.click();
        }

        const yesButton = this.page.getByRole('button', { name: /^yes$/i }).first();
        await expect(yesButton, '"YES" button in the host invitation modal should be visible').toBeVisible({ timeout: 10000 });
        await yesButton.click();
    }

    async leaveRoomAsSoleHost() {
        await expect(this.leaveQuietlyButton, 'Leave quietly button should be visible for the sole host').toBeVisible({ timeout: 15000 });
        await this.leaveQuietlyButton.click();

        const confirmLeaveButton = this.page.getByRole('button').filter({ hasText: /^LEAVE$/i }).first();
        if (await confirmLeaveButton.isVisible({ timeout: 10000 }).catch(() => false)) {
            await confirmLeaveButton.click();
        }

        const closeRoomButton = this.page.getByRole('button', { name: /Leave\s*&\s*close/i }).first();
        await expect(closeRoomButton, 'App should prompt the sole host to close the room since there is no co-host').toBeVisible({ timeout: 5000 });
        await closeRoomButton.click();

        await expect(this.leaveQuietlyButton, 'Room panel should close after the sole host closes the room').toBeHidden({ timeout: 15000 });
    }

    async leaveRoomExpectingTakeover() {
        await expect(this.leaveQuietlyButton, 'Leave quietly button should be visible for the original host').toBeVisible({ timeout: 15000 });
        await this.leaveQuietlyButton.click();

        const confirmLeaveButton = this.page.getByRole('button').filter({ hasText: /^LEAVE$/i }).first();
        await expect(confirmLeaveButton, '"LEAVE" confirmation button should appear after clicking Leave quietly').toBeVisible({ timeout: 15000 });
        await confirmLeaveButton.click();

        const closeRoomButton = this.page.getByRole('button', { name: /Leave\s*&\s*close/i }).first();
        if (await closeRoomButton.isVisible({ timeout: 3000 }).catch(() => false)) {
            throw new Error('The app still asked the original host to close the room, which means the promoted member did not take over as expected.');
        }

        await expect(this.leaveQuietlyButton, 'Room panel should close after the original host leaves').toBeHidden({ timeout: 15000 });
    }

    async expectAudienceMember(displayName: string) {
        const managedCard = this.audienceCard(displayName);
        if (await managedCard.isVisible({ timeout: 5000 }).catch(() => false)) {
            return;
        }

        const firstName = displayName.split(' ')[0];
        const firstNameRegex = new RegExp(escapeRegex(firstName), 'i');
        const audienceSection = this.page.locator('p').filter({ hasText: /^audience$/i }).locator('..');
        const nameInAudience = audienceSection.getByText(firstNameRegex).first();
        await expect(nameInAudience, `Audience member "${displayName}" should be visible in the room`).toBeVisible({ timeout: 15000 });
    }

    async expectPromotedHost(displayName: string, expectedHostCount: number) {
        await expect(this.hostCard(displayName), `Promoted host "${displayName}" should be visible in the host section`).toBeVisible({ timeout: 15000 });
        await expect(this.getHostCards(), `Room should show ${expectedHostCount} host card(s)`).toHaveCount(expectedHostCount, { timeout: 15000 });
    }

    async expectRoomContinuesWithSingleHost(displayName: string) {
        await this.expectPromotedHost(displayName, 1);
        await expect(this.leaveQuietlyButton, 'Promoted host should still be inside an active room').toBeVisible({ timeout: 15000 });
    }
}
