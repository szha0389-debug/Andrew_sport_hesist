import { Page, Locator, expect } from '@playwright/test';

export class BackchatPage {
    readonly page: Page;

    // --- General Headers & Buttons ---
    readonly pageTitle: Locator;
    readonly fanStadiumTitle: Locator;
    readonly newLockerRoomBtn: Locator;

    // --- Live 24/7 Stadium ---
    readonly live247Badge: Locator;
    readonly joinDiscussionBtn: Locator;
    readonly chatInput: Locator;

    // --- Chat Form Elements ---
    readonly chatActionBtn: Locator;
    readonly chatInputTextArea: Locator;
    readonly sendChatBtn: Locator;
    readonly stickerIconBtn: Locator;
    readonly stickersTab: Locator;

    // --- Room Lists ---
    readonly liveLockerRoomsSection: Locator;
    readonly upcomingLockerRoomsSection: Locator;

    // --- Start / Edit Room Drawer ---
    readonly startRoomDrawerTitle: Locator;
    readonly editRoomDrawerTitle: Locator;
    readonly topicInput: Locator;
    readonly dateInput: Locator;
    readonly timeInput: Locator;
    readonly openRoomOption: Locator;
    readonly lockedRoomOption: Locator;
    readonly inviteLaterCheckbox: Locator;
    readonly createRoomBtn: Locator;
    readonly saveChangesBtn: Locator;
    readonly deleteRoomBtn: Locator;

    // --- Knock Room Drawer ---
    readonly knockRoomDrawerTitle: Locator; // Text: "LOCKED ROOM" or "You have been removed..."
    readonly knockBtn: Locator;
    readonly knockBackBtn: Locator;

    // --- Success/Info Modals ---
    readonly roomCreatedSuccessModal: Locator;
    readonly okayBtn: Locator;

    constructor(page: Page) {
        this.page = page;

        // General
        this.pageTitle = page.locator('h1, h2, div, p').filter({ hasText: /^BACKCHAT$/i }).first();
        this.fanStadiumTitle = page.getByText(/FAN STADIUM/i).first();
        this.newLockerRoomBtn = page.getByRole('button', { name: /NEW LOCKER ROOM/i }).first();

        // Join Discussion
        this.live247Badge = page.getByText(/LIVE 24\/7/i).first();
        this.joinDiscussionBtn = page.getByText(/JOIN THE DISCUSSION/i).first();
        this.chatInput = page.locator('textarea[placeholder*="comment" i]').first();

        // Chat Form
        this.chatActionBtn = page.locator('.chat-action-btn:has(svg)').first();
        this.chatInputTextArea = page.locator('textarea[placeholder*="comment" i]').first();
        // The form has 2 SVGs minimum if no other icons exist, 0 is circle close, 1 is smile face
        this.stickerIconBtn = page.locator('form svg').nth(1);
        this.sendChatBtn = page.locator('form button[type="submit"]').first();
        this.stickersTab = page.getByText('Stickers', { exact: true }).first();

        // Room Lists Section titles
        this.liveLockerRoomsSection = page.getByRole('heading', { name: 'Live Locker Rooms' }).first();
        this.upcomingLockerRoomsSection = page.locator('h2').filter({ hasText: /UPCOMING LOCKER ROOMS/i }).first();

        // Start Room Drawer form inputs
        this.startRoomDrawerTitle = page.locator('p').filter({ hasText: /^START A ROOM$/i }).first();
        this.editRoomDrawerTitle = page.locator('p').filter({ hasText: /^EDIT ROOM$/i }).first();
        this.topicInput = page.getByPlaceholder(/Type a title for your room/i).first();
        this.dateInput = page.getByPlaceholder(/DD\/MM\/YYYY/i).first();
        this.timeInput = page.getByPlaceholder(/HH:MM/i).first();

        // Room Type
        this.openRoomOption = page.locator('.type-box').filter({ hasText: /^OPEN ROOM$/i }).first();
        this.lockedRoomOption = page.locator('.type-box').filter({ hasText: /^LOCKED ROOM$/i }).first();

        // Members
        // We look for the general text sibling/parent structure for the checkbox
        this.inviteLaterCheckbox = page.locator('label').filter({ has: page.locator('input[type="checkbox"]') }).or(page.locator('input[type="checkbox"]')).first();

        // Submit buttons
        this.createRoomBtn = page.getByRole('button', { name: /CREATE ROOM & SEND INVITES/i }).first();
        this.saveChangesBtn = page.getByRole('button', { name: /SAVE CHANGES/i }).first();
        this.deleteRoomBtn = page.getByRole('button', { name: /DELETE ROOM/i }).first();

        // Knock Room
        this.knockRoomDrawerTitle = page.getByText(/LOCKED ROOM|You have been removed from the room/i).first();
        this.knockBtn = page.getByRole('button', { name: /^KNOCK$/i }).first();
        this.knockBackBtn = page.getByRole('button', { name: /^BACK$/i }).first();

        // Modals
        this.roomCreatedSuccessModal = page.getByText('Room created!', { exact: true }).first();
        // Since we need to verify room name, we will locate it dynamically in steps
        this.okayBtn = page.getByRole('button', { name: /^Okay$/i }).first();
    }

    /**
     * Navigate to generic backchat route if needed
     */
    async goto() {
        await this.page.goto('back-chat', { waitUntil: 'networkidle' });
        await this.waitForPageLoad();
    }

    async verifyChatInputVisible() {
        await expect(this.chatInput).toBeVisible({ timeout: 15000 });
    }

    async waitForPageLoad() {
        await expect(this.pageTitle).toBeVisible({ timeout: 15000 });
        await expect(this.fanStadiumTitle).toBeVisible({ timeout: 15000 });
    }

    async checkPermissionMessage() {
        // Find "You do not have permission" text
        const messageLocator = this.page.getByText(/You do not have permission to access this resource./i).first();
        await expect(messageLocator).toBeVisible({ timeout: 15000 });
    }

    /**
     * Locate a specific room item card by its EXACT topic.
     * We use a case-insensitive regex match scoped to the exact topic string.
     */
    getRoomByTopic(topic: string): Locator {
        const topicRegex = new RegExp(`^${topic.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
        // Filter the room container elements. Room components have specific classes and contain the topic.
        return this.page.locator('.border-violet-350.text-white').filter({ hasText: topicRegex }).first();
    }

    /**
     * Check if a room is visibly displaying a "LIVE" badge.
     */
    async isRoomLive(topic: string): Promise<boolean> {
        const room = this.getRoomByTopic(topic);
        const liveBadge = room.getByText(/^LIVE$/i);
        return await liveBadge.isVisible();
    }

    /**
     * Click on a specific room item.
     */
    async clickRoom(topic: string) {
        const room = this.getRoomByTopic(topic);
        await room.click();
    }

    /**
     * Click the "EDIT" button on a room item (only visible if user is owner).
     */
    async clickEditRoom(topic: string) {
        const room = this.getRoomByTopic(topic);
        const editBtn = room.getByText(/^EDIT$/i);
        await editBtn.waitFor({ state: 'visible', timeout: 5000 });
        await editBtn.click();
    }

    /**
     * Toggle the reminder (Clock/Plus icon) for a specific room.
     */
    async triggerRoomReminder(topic: string) {
        const room = this.getRoomByTopic(topic);
        const reminderBtn = room.locator('.clock-btn').first();
        await reminderBtn.waitFor({ state: 'visible', timeout: 5000 });
        await reminderBtn.click();
    }

    /**
     * Open the 'NEW LOCKER ROOM' drawer.
     */
    async clickNewLockerRoom() {
        await this.newLockerRoomBtn.waitFor({ state: 'visible' });
        await this.newLockerRoomBtn.click();
        await this.startRoomDrawerTitle.waitFor({ state: 'visible', timeout: 10000 });
    }

    /**
     * Fill the initial Create/Edit Room form inputs.
     * 
     * @param options The form values. Note: date and time inputs might open complex pickers,
     * so ensure custom helper steps if complex Playwright picker interactions are needed.
     */
    async fillRoomDetails(options: {
        topic?: string;
        date?: string; // Example format "12/12/2026"
        time?: string; // Example format "12:00 PM"
        roomType?: 'open' | 'locked';
        inviteLater?: boolean;
    }) {
        if (options.topic !== undefined) {
            await this.topicInput.fill(options.topic);
        }

        if (options.date !== undefined) {
            // Depending on the "PurpleDatePicker" implementation, simply filling might be blocked by readonly.
            // If it is read-only, we might need a more complex interaction.
            await this.dateInput.click();
            await this.dateInput.fill(options.date);
            await this.page.keyboard.press('Enter');
        }

        if (options.time !== undefined) {
            await this.timeInput.click();
            await this.timeInput.fill(options.time);
            await this.page.keyboard.press('Enter');
        }

        if (options.roomType === 'open') {
            await this.openRoomOption.click();
        } else if (options.roomType === 'locked') {
            await this.lockedRoomOption.click();
        }

        if (options.inviteLater === true) {
            // First check if visible (appears if no members invited)
            if (await this.inviteLaterCheckbox.isVisible()) {
                const isChecked = await this.inviteLaterCheckbox.isChecked();
                if (!isChecked) {
                    await this.inviteLaterCheckbox.check({ force: true });
                }
            }
        }
    }

    async submitCreateRoom() {
        await this.createRoomBtn.waitFor({ state: 'visible' });
        await this.createRoomBtn.click();
    }

    async submitSaveChanges() {
        await this.saveChangesBtn.waitFor({ state: 'visible' });
        await this.saveChangesBtn.click();
    }

    async clickDeleteRoom() {
        await this.deleteRoomBtn.waitFor({ state: 'visible' });
        await this.deleteRoomBtn.click();
    }

    // Chat Actions
    async clickOpenChatInput() {
        if (await this.chatActionBtn.isVisible()) {
            await this.chatActionBtn.click();
        }
    }

    async sendTextMessage(message: string) {
        // Open the chat input if the action button is visible
        if (await this.chatActionBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
            await this.chatActionBtn.click();
        }
        await this.chatInputTextArea.waitFor({ state: 'visible', timeout: 5000 });
        await this.chatInputTextArea.fill(message);
        await this.sendChatBtn.click();
    }

    async sendSticker() {
        await this.stickerIconBtn.waitFor({ state: 'visible' });
        await this.stickerIconBtn.click();

        await this.stickersTab.waitFor({ state: 'visible' });
        await this.stickersTab.click();

        const stickerImg = this.page.locator('img.min-w-\\[80px\\]').first();
        await stickerImg.waitFor({ state: 'visible', timeout: 15000 });
        await stickerImg.click();
    }
}

