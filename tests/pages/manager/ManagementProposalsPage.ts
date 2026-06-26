import { Page, Locator, expect } from '@playwright/test';

export class ManagementProposalsPage {
    readonly page: Page;

    // Page Header
    readonly pageTitle: Locator;
    readonly clubName: Locator;

    // Tabs
    readonly ongoingTab: Locator;
    readonly approvedTab: Locator;
    readonly rejectedTab: Locator;

    // Search and Filters
    readonly searchInput: Locator;
    readonly sortDropdown: Locator;
    readonly filterDropdown: Locator;

    // Proposal Cards
    readonly proposalCards: Locator;

    // Detail Modal / View
    readonly detailModal: Locator;
    readonly vetoButton: Locator;
    readonly publishItButton: Locator;
    readonly vetoReasonInput: Locator;
    readonly ruleOutReasonInput: Locator;
    readonly applyVetoButton: Locator;
    readonly confirmVetoButton: Locator;
    readonly vetoSuccessModal: Locator;
    readonly okayButton: Locator;

    // Direct Proposal Form Locators
    readonly supportRejectLogic: Locator;
    readonly likedLogic: Locator;
    readonly typeOfProposalDropdown: Locator;
    readonly categoryOnField: Locator;
    readonly categoryOffField: Locator;
    readonly categoryMgmtDecision: Locator;
    readonly categoryPosition: Locator;
    readonly titleInput: Locator;
    readonly descriptionTextarea: Locator;
    readonly votingDurationSelect: Locator;
    readonly postedTimeSelect: Locator;
    readonly submitButton: Locator;
    readonly postSuccessModal: Locator;
    readonly postOkayButton: Locator;

    // Loading
    readonly loadingSpinner: Locator;

    constructor(page: Page) {
        this.page = page;

        // Header - Based on src/pages/proposals/index.tsx
        this.pageTitle = page.locator('h1').filter({ hasText: /proposals/i }).first();
        this.clubName = page.locator('.text-gray-600.text-base').first();

        // Tabs - Find any div/span with the text "Ongoing" for page-agnostic behavior
        this.ongoingTab = page.locator('div, span').filter({ hasText: /^ongoing/i }).first();
        this.approvedTab = page.locator('div, span').filter({ hasText: /^approved/i }).first();
        this.rejectedTab = page.locator('div, span').filter({ hasText: /^rejected/i }).first();

        // Search and Filters
        this.searchInput = page.locator('input[placeholder="Search"]').first();
        this.sortDropdown = page.locator('.ant-select').filter({ has: page.locator('.anticon-sort-ascending, .anticon-sort-descending') }).first();
        this.filterDropdown = page.locator('.ant-select').filter({ hasText: /filter/i }).first();

        // Proposal Cards - Structural locator to target the exact card container slots
        // Updated to use the outer card container which has bg-white and cursor-pointer
        this.proposalCards = page.locator('.cursor-pointer.bg-white');

        // Detail View - Based on src/layouts/admin/proposal-detail/index.tsx
        this.detailModal = page.locator('.proposal-detail-modal');
        this.vetoButton = page.locator('button').filter({ hasText: /^veto$/i });
        this.publishItButton = page.locator('button').filter({ hasText: /publish it!/i });

        // Veto Reason - Targeted by placeholder
        this.vetoReasonInput = page.getByPlaceholder('Reason for Veto');
        this.ruleOutReasonInput = page.getByRole('textbox', { name: 'Reason for Ruling out' });
        this.applyVetoButton = page.getByRole('button', { name: 'APPLY VETO' });
        this.confirmVetoButton = page.locator('.swal2-confirm, button:has-text("Confirm Veto")').first();
        this.vetoSuccessModal = page.locator('div').filter({ hasText: /YOUR VETO WAS APPLIED!/i }).first();
        this.okayButton = page.getByRole('button', { name: 'OKAY' }).first();

        // Direct Proposal Form Locators
        this.supportRejectLogic = page.getByText(/support or reject/i).first();
        this.likedLogic = page.getByText(/liked/i).first();

        this.typeOfProposalDropdown = page.locator('h1').filter({ hasText: /TYPE OF PROPOSAL/i }).locator('xpath=following-sibling::div[1]');
        this.categoryOnField = page.getByText(/on-field decision/i).first();
        this.categoryOffField = page.getByText(/off-field decision/i).first();
        this.categoryMgmtDecision = page.getByText(/management decision/i).first();
        this.categoryPosition = page.getByText(/^position$/i).first();

        this.titleInput = page.getByPlaceholder(/type a title/i).or(page.locator('input[placeholder*="title" i]')).or(page.locator('input[type="text"]')).filter({ visible: true }).first();
        this.descriptionTextarea = page.getByPlaceholder(/tell us more about/i).filter({ visible: true }).first();
        
        // Relative location to avoid brittle class names
        this.votingDurationSelect = page.getByText(/voting stage/i).filter({ visible: true }).locator('xpath=following-sibling::div').first();
        
        this.postedTimeSelect = page.locator('.select-posted-time').or(page.locator('.ant-select-selector').filter({ hasText: /NOW/i })).or(page.locator('.ant-select').filter({ hasText: /select posting time/i })).filter({ visible: true }).first();
        this.submitButton = page.locator('button').filter({ hasText: /^submit$/i, visible: true }).first();
        this.postSuccessModal = page.locator('div').filter({ hasText: /YOUR PROPOSAL IS POSTED!/i, visible: true }).first();
        this.postOkayButton = page.locator('button').filter({ hasText: /^ok(?:ay)?$/i }).first();

        this.loadingSpinner = page.locator('.ant-spin-spinning, .ngx-spinner-overlay');
    }

    async goto() {
        await this.page.goto('proposals', { waitUntil: 'networkidle' });
        await this.waitForPageLoad();
    }

    async waitForPageLoad() {
        await this.loadingSpinner.waitFor({ state: 'hidden', timeout: 30000 }).catch(() => { });
        await expect(this.ongoingTab).toBeVisible({ timeout: 15000 });
    }

    async switchTab(tab: 'ongoing' | 'approved' | 'rejected') {
        const tabMap = {
            ongoing: this.ongoingTab,
            approved: this.approvedTab,
            rejected: this.rejectedTab
        };
        await tabMap[tab].click();
        await this.page.waitForTimeout(500); // Wait for animations/loading
    }

    async clickTab(tabName: string) {
        const tab = this.page.getByText(new RegExp(`^${tabName}`, 'i')).first();
        await tab.click();
        await this.page.waitForTimeout(2000); // Wait a bit longer for API to load data
    }

    getCardByTitle(titleRegex: RegExp) {
        if (this.page.url().includes('ideas')) {
            return this.page.locator('.bg-white').filter({ hasText: titleRegex }).first();
        }
        if (this.page.url().includes('veto-holds')) {
            return this.page.getByText(titleRegex).first();
        }
        // For Club Proposals, the card might just have cursor-pointer and no bg-white in new UI
        return this.page.locator('.cursor-pointer').filter({ hasText: titleRegex }).first();
    }

    async waitForCardToAppear(title: string | RegExp, expectedLogic?: string, timeout = 30000) {
        // Need to wait until list gets loaded before checking cards
        await this.page.waitForTimeout(2000);
        
        let titleRegex = typeof title === 'string' ? new RegExp(title, 'i') : title;
        // Escape standard literal text if creating regex from string manually to avoid syntax errors
        if (typeof title === 'string') {
           titleRegex = new RegExp(title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
        }

        const card = this.getCardByTitle(titleRegex);
        try {
            await card.waitFor({ state: 'visible', timeout });
        } catch (e) {
            throw new Error(`Card with title '${title}' not found on page ${this.page.url()} within ${timeout}ms.`);
        }
    }

    async waitForCardToDisappear(title: string, timeout: number = 30000) {
        const titleRegex = new RegExp(title.replace(/\s+/g, '\\s+'), 'i');
        const card = this.getCardByTitle(titleRegex);
        await card.waitFor({ state: 'hidden', timeout });
    }

    async openProposalByTitle(title: string) {
        const titleRegex = new RegExp(title.replace(/\s+/g, '\\s+'), 'i');
        let card = this.getCardByTitle(titleRegex);

        if (this.page.url().includes('ideas')) {
            // For Ideas tab, click the specific title text inside the card to guarantee event bubbling
            await card.getByText(titleRegex).first().click({ force: true });
        } else {
            await card.click();
        }
        
        // Use generic wait, the step definition will validate the specific drawer classes
        await this.page.waitForTimeout(1000);
    }

    async clickViewDetails(title: string) {
        const card = this.proposalCards.filter({ hasText: title }).first();
        // Sometimes the card itself is clickable, sometimes it has a specific button
        const viewDetailsBtn = card.locator('button').filter({ hasText: /view details/i });
        if (await viewDetailsBtn.isVisible()) {
            await viewDetailsBtn.click();
        } else {
            await card.click();
        }
    }

    async clickVeto() {
        await this.vetoButton.click();
    }

    async inputVetoReason(reason: string) {
        // Wait for the reason input to appear (might be in a popup)
        await this.vetoReasonInput.waitFor({ state: 'visible', timeout: 5000 });
        // Scroll into view to ensure visibility as requested
        await this.vetoReasonInput.scrollIntoViewIfNeeded();
        await this.vetoReasonInput.fill(reason);
    }

    async inputRuleOutReason(reason: string) {
        // Wait for the reason input to appear (might be in a popup)
        await this.ruleOutReasonInput.waitFor({ state: 'visible', timeout: 5000 });
        // Scroll into view to ensure visibility as requested
        await this.ruleOutReasonInput.scrollIntoViewIfNeeded();
        await this.ruleOutReasonInput.fill(reason);
    }

    async confirmAction() {
        // Generic confirm for SweetAlert2 popups
        const confirmBtn = this.page.locator('.swal2-confirm');
        await confirmBtn.click();
    }

    async clickPublishIt() {
        await this.publishItButton.click();
    }

    async verifyProposalPublished() {
        // Check for success message or status change
        await expect(this.page.locator('text=/published|success/i')).toBeVisible();
    }

    async verifyProposalVetoed() {
        await expect(this.page.locator('text=/vetoed|success/i')).toBeVisible();
    }

    async verifyVetoSuccess() {
        await this.vetoSuccessModal.first().waitFor({ state: 'visible', timeout: 10000 });
        await this.okayButton.click();
        await this.vetoSuccessModal.first().waitFor({ state: 'hidden', timeout: 5000 });
    }

    async veto(title: string, actionText: string = 'veto') {

        // Wait for the specific card with the title to be visible (includes refresh fallback)
        await this.waitForCardToAppear(title);

        const titleRegex = new RegExp(title.replace(/\s+/g, '\\s+'), 'i');
        const card = this.getCardByTitle(titleRegex);

        let actionBtn;
        if (this.page.url().includes('ideas')) {
            // Fallback for Ideas tab: the button is a sibling of the .bg-white container, so we check parent
            actionBtn = card.locator('xpath=..').locator('button').filter({ hasText: new RegExp(`^${actionText}$`, 'i') }).filter({ visible: true }).first();
        } else {
            actionBtn = card.locator('button').filter({ hasText: new RegExp(`^${actionText}$`, 'i') }).filter({ visible: true }).first();
        }

        if (await actionBtn.isVisible({ timeout: 5000 }).catch(() => false)) {
            await actionBtn.click();
        } else {
            await this.openProposalByTitle(title);
            // Search for button in details/modal
            const detailBtn = this.page.locator('button').filter({ hasText: new RegExp(`^${actionText}$`, 'i') }).filter({ visible: true }).first();
            await detailBtn.waitFor({ state: 'visible', timeout: 5000 });
            await detailBtn.click();
        }
    }

    async selectDuration(container: Locator, value: string) {
        try {
            await container.scrollIntoViewIfNeeded({ timeout: 5000 });
            // The container itself is the wrapper, the actual select might be inside
            const selectBox = container.locator('.ant-select').first();
            if (await selectBox.isVisible({ timeout: 1000 })) {
                await selectBox.click({ force: true, timeout: 2000 });
            } else {
                await container.click({ force: true, timeout: 2000 });
            }
            await this.page.waitForTimeout(500);

            // Handle new Dual-Column time picker (e.g. "5 Minutes" -> "5" and "Minutes")
            const parts = value.split(' ');
            if (parts.length >= 2) {
                const amount = parts[0];
                const unit = parts.slice(1).join(' ');

                // 1. Click Amount
                const popup = this.page.locator('.ant-select-dropdown, .rc-virtual-list').filter({ visible: true }).first();
                const amountEl = popup.locator('div, li').filter({ hasText: new RegExp(`^${amount}$`, 'i') }).first();
                if (await amountEl.isVisible({ timeout: 2000 })) {
                    await amountEl.click({ force: true });
                    await this.page.waitForTimeout(200);
                } else {
                    // super fallback
                    await this.page.getByText(amount, { exact: true }).filter({ visible: true }).last().click({ force: true }).catch(()=>{});
                }

                // 2. Click Unit
                const unitEl = popup.locator('div, li').filter({ hasText: new RegExp(`^${unit}$`, 'i') }).first();
                if (await unitEl.isVisible({ timeout: 2000 })) {
                    await unitEl.click({ force: true });
                    await this.page.waitForTimeout(500);
                } else {
                    // super fallback
                    await this.page.getByText(unit, { exact: true }).filter({ visible: true }).last().click({ force: true }).catch(()=>{});
                }
                
                // 3. COLLAPSE Picker (prevent it from pushing Submit out of viewport)
                if (await selectBox.isVisible({ timeout: 1000 })) {
                    await selectBox.click({ force: true, timeout: 2000 });
                } else {
                    await container.click({ force: true, timeout: 2000 });
                }
                await this.page.waitForTimeout(500);
            } else {
                // Fallback for single option (legacy)
                const option = this.page.locator('.ant-select-item-option').filter({ hasText: new RegExp(`^${value}$`, 'i') }).filter({ visible: true }).first();
                if (await option.isVisible({ timeout: 3000 })) {
                    await option.scrollIntoViewIfNeeded();
                    await option.click({ force: true });
                    await this.page.waitForTimeout(500);
                } else {
                    console.log(`Warning: Duration option '${value}' not found in dropdown.`);
                }
            }
        } catch (e) {
            console.log(`Warning: selectDuration failed. Reason: ${e}`);
        }
    }

    async createDirectProposal(category: string, logic: string, data: any) {

        // 1. Select Logic (Support or Reject vs Liked)
        let logicLocator: Locator;
        if (logic.toLowerCase().includes('support') || logic.toLowerCase().includes('reject') || logic.toLowerCase().includes('two options')) {
            logicLocator = this.supportRejectLogic;
        } else {
            logicLocator = this.likedLogic;
        }
        await logicLocator.click({ timeout: 5000 }).catch(() => {
            console.log(`Warning: Failed to click logic ${logic}, it might be preselected or missing.`);
        });

        // 2. Select Category
        let clicked = false;
        try {
            // Wait for the modal and the Type of Proposal header to be fully visible and stable
            await this.typeOfProposalDropdown.waitFor({ state: 'visible', timeout: 10000 });
            await this.page.waitForTimeout(1000); // the user explicitly requested to wait for data to load
            
            // Expand the custom TYPE OF PROPOSAL dropdown overlay
            await this.typeOfProposalDropdown.click({ force: true, timeout: 5000 });
            await this.page.waitForTimeout(1000); // Wait for the custom card overlay to expand

            // Scope strictly to the modal/dropdown to avoid clicking background cards
            const overlay = this.page.locator('.ant-select-dropdown, .create-proposal-modal, .ant-modal-content').filter({ visible: true }).last();

            // Select the target card
            const categoryOption = overlay.locator('div, h1, h2, h3, h4, span').filter({ hasText: new RegExp(`^${category}$`, 'i') }).last();
            if (await categoryOption.isVisible({ timeout: 5000 })) {
                // Click the card wrapper to ensure checkbox is checked
                await categoryOption.click({ force: true });
                await this.page.waitForTimeout(500);
            } else {
                // Fallback for text if card wrapper isn't matched
                await overlay.getByText(new RegExp(`^${category}$`, 'i')).last().click({ force: true });
                await this.page.waitForTimeout(500);
            }

            // The dropdown auto-collapses here, so no need to click it again!
            await this.page.waitForTimeout(1000); // Wait for description/rest of form to animate into view
            clicked = true;
        } catch(e) {
            // Ignore custom overlay error, fall through to legacy logic if needed
        }

        // 3. Fill Form
        const baseTitle = data.title || "Mgmt";
        const ts = Date.now().toString().slice(-6); // use short timestamp to prevent duplicates
        const actualTitle = `${baseTitle.substring(0, 10)}${ts}`; // e.g. Single Cho173821

        await this.titleInput.fill(actualTitle);
        await this.descriptionTextarea.fill(data.description || 'Description');

        // 4. Select Durations
        if (data.votingStageDuration) {
            await this.selectDuration(this.votingDurationSelect, data.votingStageDuration);
        }

        if (data.delayPost) {
            // Updated to handle the custom "NOW" dropdown
            if (await this.postedTimeSelect.isVisible()) {
                await this.postedTimeSelect.click();
                await this.page.getByText(data.delayPost).first().click();
            }
        }

        // 6. Submit
        await this.page.waitForTimeout(2000); // 1. Wait a little bit before clicking Submit
        
        // Wait for submit to be enabled
        await expect(this.submitButton).toBeEnabled({ timeout: 5000 }).catch(() => {
            console.log("Warning: Submit button is not enabled immediately. Proceeding anyway.");
        });
        
        await this.submitButton.click({ force: true });

        // 7. Success confirmation (2. Wait for success message before checking)
        try {
            await this.postSuccessModal.waitFor({ state: 'visible', timeout: 15000 });
            await this.postOkayButton.click({ timeout: 5000 });
            // Wait for modal to disappear
            await this.postSuccessModal.waitFor({ state: 'hidden', timeout: 5000 });
        } catch (e) {
            console.log("Success modal did not appear or okay button was missing:", e);
        }

        // Wait completely for it to close
        await this.page.waitForTimeout(2000);
        return actualTitle;
    }

    async approveProposal(title: string) {
        await this.clickTab('Ongoing');
        await this.openProposalByTitle(title);

        // Wait for Publish button in detail modal
        await this.publishItButton.waitFor({ state: 'visible' });
        await this.clickPublishIt();

        // Handle confirmation if it appears
        try {
            const confirmBtn = this.page.locator('.swal2-confirm');
            await confirmBtn.waitFor({ state: 'visible', timeout: 3000 });
            await confirmBtn.click();
        } catch (e) {
        }

        await this.verifyProposalPublished();
    }

    async executeProposal(title: string) {
        // Assume we are already on the correct page (e.g., Results & Actions)
        await this.openProposalByTitle(title);

        // Wait for Execute button in detail modal
        const executeBtn = this.page.locator('button').filter({ hasText: /^execute$/i }).first();
        await executeBtn.waitFor({ state: 'visible', timeout: 5000 });
        await executeBtn.click();

        // Handle confirmation if it appears
        try {
            const confirmBtn = this.page.locator('.swal2-confirm');
            if (await confirmBtn.isVisible({ timeout: 2000 })) {
                await confirmBtn.click();
            }
        } catch (e) {
        }

        await expect(this.page.locator('text=/actioned|executed|success/i')).toBeVisible();
    }

    async openExistingActionableProposal(): Promise<string> {
        await this.proposalCards.first().waitFor({ state: 'visible', timeout: 10000 });
        const firstCard = this.proposalCards.first();
        const title = (await firstCard.locator('h3, .text-lg, .font-bold').first().textContent()) || "Existing Proposal";
        await firstCard.click();
        await this.detailModal.waitFor({ state: 'visible', timeout: 10000 });
        return title.trim();
    }
}
