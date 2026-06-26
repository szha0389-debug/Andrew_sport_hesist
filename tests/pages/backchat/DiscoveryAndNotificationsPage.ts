import { Page, Locator } from '@playwright/test';
import { BackchatPage } from './BackchatPage';

export class DiscoveryAndNotificationsPage extends BackchatPage {
    readonly searchIconBtn: Locator;
    readonly searchInput: Locator;
    readonly filterIconBtn: Locator;
    readonly sortIconBtn: Locator;
    readonly clearSearchBtn: Locator;

    readonly liveLockerRoomsSection: Locator;
    readonly memberSearchInput: Locator;
    readonly invitationPopup: Locator;
    readonly invitationAcceptBtn: Locator;
    readonly invitationRejectBtn: Locator;
    readonly invitationToast: Locator;
    readonly liveReminderToast: Locator;
    readonly invitationRoomTopic: Locator;

    constructor(page: Page) {
        super(page);

        // Scope specifically to the w-1/2 column that contains the Live Locker Rooms header
        // This avoids catching cards from Upcoming Locker Rooms or Join Discussion
        this.liveLockerRoomsSection = page.locator('div.w-1\\/2').filter({
            has: page.locator('h2', { hasText: /Live Locker Rooms/i })
        }).first();

        // Robust locators using SVG path data, scoped to the section
        this.searchIconBtn = this.liveLockerRoomsSection.locator('svg').filter({ has: page.locator('path[d="M22.8578 22.8578L18.333 18.333"]') }).first();
        this.sortIconBtn = this.liveLockerRoomsSection.locator('svg').filter({ has: page.locator('path[d="M8 9.14258H25.1429"]') }).first();
        this.filterIconBtn = this.liveLockerRoomsSection.locator('svg').filter({ has: page.locator('path[d^="M14.9301 21.1971"]') }).first();

        this.searchInput = this.liveLockerRoomsSection.getByPlaceholder('Search for rooms, hosts or attendees...');
        this.clearSearchBtn = this.liveLockerRoomsSection.locator('svg').filter({ has: page.locator('path[d^="M14.6786 0.571429"]') }).first();

        // Invitations
        this.memberSearchInput = page.getByPlaceholder(/Search people/i).first();
        this.invitationPopup = page.locator('.ant-modal-content').filter({ hasText: /INVITE|Invitation/i }).last();
        this.invitationAcceptBtn = page.getByRole('button', { name: /Accept/i }).first();
        this.invitationRejectBtn = page.getByRole('button', { name: /Decline/i }).first();
        this.invitationToast = page.locator('.ant-notification-notice').filter({ hasText: /HAS INVITED YOU TO A (OPEN|LOCKER) ROOM SESSION STARTING NOW/i }).first();
        this.liveReminderToast = page.locator('.ant-notification-notice').filter({ hasText: /LIVE NOW|STARTING NOW/i }).first();
        this.invitationRoomTopic = this.invitationPopup.locator('p.font-medium').first();
    }

    /**
     * Locate a filter or sort option in the active popover.
     */
    popoverOption(text: string): Locator {
        return this.page.locator('.ant-popover-inner p, .ant-popover-inner div[role="button"], .ant-popover-inner span').filter({ hasText: new RegExp(text, 'i') }).first();
    }

    async clickSearchIcon() {
        await this.searchIconBtn.waitFor({ state: 'visible', timeout: 5000 });
        await this.searchIconBtn.click();
    }

    async fillSearch(text: string) {
        await this.searchInput.waitFor({ state: 'visible', timeout: 5000 });
        await this.searchInput.fill(text);
        // Wait a slight delay or press enter depending on frontend behavior, assuming type-ahead here
    }

    async clearSearch() {
        if (await this.clearSearchBtn.isVisible()) {
            await this.clearSearchBtn.click();
        } else {
            await this.searchInput.clear();
        }
    }

    async clickInvitationToast() {
        await this.invitationToast.waitFor({ state: 'visible', timeout: 10000 });
        await this.invitationToast.click();
    }
}
