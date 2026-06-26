import { Page, Locator, expect } from '@playwright/test';

export class ProposalPage {
    readonly page: Page;

    // Navigation
    readonly createProposalButton: Locator;
    readonly proposalsTab: Locator;

    // Create Proposal Form
    readonly titleInput: Locator;
    readonly descriptionInput: Locator;
    readonly submitButton: Locator;
    readonly successMessage: Locator;

    // Proposal Details
    readonly voteYesButton: Locator;
    readonly voteNoButton: Locator;
    readonly confirmVoteButton: Locator;
    readonly proposalStatus: Locator; // e.g., 'Active', 'Cancelled'

    // Management Actions (Manager/Admin)
    readonly manageMenuButton: Locator; // Three dots or 'Manage' button
    readonly cancelProposalOption: Locator;
    readonly vetoProposalOption: Locator;
    readonly ruleOutProposalOption: Locator;
    readonly confirmActionButton: Locator;

    // Credits / User Info
    readonly userCreditsBalance: Locator;

    constructor(page: Page) {
        this.page = page;

        // Selectors - Verified via inspection
        this.createProposalButton = page.locator('button.ant-btn-primary:has-text("New idea")');
        this.proposalsTab = page.locator('li:has-text("War Room")');

        // Form - Predicted (Blocked by modal on Guest)
        this.titleInput = page.locator('input[name="title"]');
        this.descriptionInput = page.locator('textarea[name="description"]');
        this.submitButton = page.locator('button.ant-btn-primary').last();
        this.successMessage = page.locator('text=Proposal created');

        // Vote Buttons - Predicted
        this.voteYesButton = page.locator('button:has-text("Yes"), [aria-label="Vote Yes"]');
        this.voteNoButton = page.locator('button:has-text("No"), [aria-label="Vote No"]');
        this.confirmVoteButton = page.locator('button:has-text("Confirm Vote")');

        // Status
        this.proposalStatus = page.locator('.proposal-status, [data-testid="status-badge"]');

        // Management
        this.manageMenuButton = page.locator('button[aria-label="More options"], .manage-menu-trigger');
        this.cancelProposalOption = page.locator('text=Cancel Proposal');
        this.vetoProposalOption = page.locator('text=Veto Proposal');
        this.ruleOutProposalOption = page.locator('text=Rule Out');
        this.confirmActionButton = page.locator('button:has-text("Confirm"), button:has-text("Proceed")');

        // Credits Display (User Profile)
        // XPath from inspection: //p[text()='Available']/preceding-sibling::p
        this.userCreditsBalance = page.locator('//p[text()="Available"]/preceding-sibling::p');
    }

    async gotoProposals() {
        // Navigate via Sidebar
        await this.proposalsTab.click();
        // Click "Ideas" tab inside War Room
        await this.page.locator('text=Ideas').click();
    }

    async gotoUserProfile() {
        await this.page.goto('/en/user-profile');
    }

    async createProposal(title: string, desc: string) {
        await this.createProposalButton.click();
        await this.titleInput.fill(title);
        await this.descriptionInput.fill(desc);
        await this.submitButton.click();
        // Return proposal ID or URL if possible for tracking
    }

    async vote(choice: 'yes' | 'no') {
        if (choice === 'yes') await this.voteYesButton.click();
        else await this.voteNoButton.click();

        if (await this.confirmVoteButton.isVisible()) {
            await this.confirmVoteButton.click();
        }
    }

    async cancelProposal() {
        await this.manageMenuButton.click();
        await this.cancelProposalOption.click();
        await this.confirmActionButton.click();
    }

    async vetoProposal() {
        await this.manageMenuButton.click();
        await this.vetoProposalOption.click();
        await this.confirmActionButton.click();
    }

    async getCredits(): Promise<number> {
        await expect(this.userCreditsBalance).toBeVisible();
        const text = await this.userCreditsBalance.innerText();
        // Remove non-numeric chars (e.g. "1,000 Credits" -> 1000)
        const numeric = text.replace(/[^0-9]/g, '');
        return parseInt(numeric, 10);
    }
}
