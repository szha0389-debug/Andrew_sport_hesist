import { Page, Locator, expect } from '@playwright/test';

export class ClubProposalsPage {
    readonly page: Page;

    // Header Actions
    readonly announcementButton: Locator;
    readonly newProposalButton: Locator;

    // Page Header info
    readonly pageTitle: Locator;
    readonly clubName: Locator;

    // Tabs
    readonly ongoingTab: Locator;
    readonly resultsTab: Locator;

    // Search and Filters
    readonly searchInput: Locator;
    readonly sortDropdown: Locator;
    readonly filterDropdown: Locator;

    // Proposal Cards
    readonly proposalCards: Locator;

    constructor(page: Page) {
        this.page = page;

        // Header Actions
        this.announcementButton = page.getByRole('button', { name: /Announcement/i });
        this.newProposalButton = page.getByRole('button', { name: /New proposal/i });

        // Header Titles
        this.pageTitle = page.locator('h1').filter({ hasText: /^Club Proposals$/i }).first();
        this.clubName = page.locator('.text-gray-600.text-base').first();

        // Tabs
        // Target the tab boxes specifically using their width class to avoid breadcrumbs.
        this.ongoingTab = page.locator('.w-\\[50\\%\\]').filter({ hasText: /^Ongoing/i }).first();
        this.resultsTab = page.locator('.w-\\[50\\%\\]').filter({ hasText: /^Results/i }).first();

        // Search and Filters
        this.searchInput = page.getByPlaceholder('Search').first();
        this.sortDropdown = page.locator('.parent-dropdown').filter({ hasText: /Sort/i }).first();
        this.filterDropdown = page.locator('.parent-dropdown').filter({ hasText: /Filter/i }).first();

        // Proposal Cards
        // Using the main container class that wraps the cards and charts
        this.proposalCards = page.locator('.shadow-card-club-proposal').or(page.locator('.chart-list'));
    }

    /**
     * Wait for the Club Proposals page to fully load
     */
    async waitForPageLoad() {
        await expect(this.pageTitle).toBeVisible({ timeout: 15000 });
        await expect(this.ongoingTab).toBeVisible({ timeout: 15000 });
    }

    /**
     * Click on a specific tab by name
     * @param tabName 'Ongoing' or 'Results'
     */
    async clickTab(tabName: 'Ongoing' | 'Results') {
        const tabMap = {
            'Ongoing': this.ongoingTab,
            'Results': this.resultsTab
        };
        const tab = tabMap[tabName];
        await tab.waitFor({ state: 'visible', timeout: 5000 });
        await tab.click();
        await this.page.waitForTimeout(1000); // Wait for tab switch animation
    }

    /**
     * Search for a term in the search input
     * @param term Search string
     */
    async search(term: string) {
        await this.searchInput.waitFor({ state: 'visible' });
        await this.searchInput.fill(term);
        // Sometimes need to press Enter if it doesn't auto-search
        await this.searchInput.press('Enter');
        await this.page.waitForTimeout(1000); // Allow time for results
    }

    /**
     * Click the "New proposal" button to start creating a new one
     */
    async clickNewProposal() {
        await this.newProposalButton.waitFor({ state: 'visible' });
        await this.newProposalButton.click();
    }

    /**
     * Get a specific proposal card by its title text (e.g. "What should we do?")
     * @param title Title of the proposal
     * @returns Locator for the specific card
     */
    getCardByTitle(title: string | RegExp): Locator {
        return this.proposalCards.filter({ hasText: title }).first();
    }

    /**
     * Click to view details of a specific proposal
     * @param title Title of the proposal to open
     */
    async openProposalByTitle(title: string | RegExp) {
        const card = this.getCardByTitle(title);
        await card.waitFor({ state: 'visible', timeout: 5000 });
        await card.click();
    }
}
