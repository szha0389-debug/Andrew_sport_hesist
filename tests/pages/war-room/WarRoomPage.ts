import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from '../BasePage';

export class WarRoomPage extends BasePage {

    // Page Header Elements
    readonly pageTitle: Locator;
    readonly clubName: Locator;
    readonly newIdeaButton: Locator;
    readonly ideasStage: Locator;
    readonly votingStage: Locator;
    readonly actionsStage: Locator;
    readonly resultsStage: Locator;

    // Proposal Card Elements (Generic)
    readonly proposalCards: Locator;
    readonly proposalCardContainers: Locator;

    // Create New Idea Modal Elements
    readonly createIdeaModal: Locator;
    readonly modalCloseButton: Locator;
    readonly modalCancelButton: Locator;
    readonly modalTitle: Locator;
    readonly typeOfIdeaDropdown: Locator;
    readonly onFieldDecisionOption: Locator;
    readonly positionOption: Locator;
    readonly titleInput: Locator;
    readonly descriptionTextarea: Locator;
    readonly ideaStageSelect: Locator;
    readonly votingStageSelect: Locator;
    readonly delayPostSelect: Locator;
    readonly submitButton: Locator;
    readonly confirmPopup: Locator;
    readonly agreeButton: Locator;
    readonly cancelButton: Locator;

    // Card Actions & Status
    readonly likeButton: Locator;
    readonly voteButton: Locator;
    readonly viewDetailsButton: Locator;
    readonly viewLikesButton: Locator;
    readonly viewVotesButton: Locator;
    readonly countdown: Locator;
    readonly scheduledBadge: Locator;
    readonly positionBadge: Locator;
    readonly vetoBadge: Locator;
    readonly vetoHoldText: Locator;

    // Progress & Stats
    readonly semiCircleChart: Locator;
    readonly percentageText: Locator;
    readonly approveLabel: Locator;
    readonly rejectLabel: Locator;

    // Result Status Badges
    readonly approvedBadge: Locator;
    readonly rejectedBadge: Locator;
    readonly vetoedBadge: Locator;
    readonly lapsedBadge: Locator;
    readonly ruleOutedBadge: Locator;

    // Filters and Search
    readonly searchInput: Locator;
    readonly sortDropdown: Locator;
    readonly filterDropdown: Locator;

    // Loading
    readonly loadingSpinner: Locator;

    constructor(page: Page) {
        super(page);

        // Page Header - Using specific selectors from source code
        this.pageTitle = page.locator('.items-baseline, .h1').filter({ hasText: /war room/i }).first();
        this.clubName = page.locator("//div[contains(@class,'items-end')]/p").first();
        this.newIdeaButton = page.locator('button').filter({ hasText: /new idea/i });
        this.ideasStage = page.locator('.ideas, .container-ideas').filter({ has: page.getByRole('heading', { name: /ideas/i }) }).first();
        this.votingStage = page.locator('.ideas, .container-ideas').filter({ has: page.getByRole('heading', { name: /voting/i }) }).first();
        this.actionsStage = page.locator('.ideas, .container-ideas').filter({ has: page.getByRole('heading', { name: /actions/i }) }).first();
        this.resultsStage = page.locator('.ideas, .container-ideas').filter({ has: page.getByRole('heading', { name: /results/i }) }).first();

        // Proposal Cards - Using specific class from source: active-card-item
        this.proposalCards = page.locator('.active-card-item');
        this.proposalCardContainers = page.locator('[id$="-container"]').filter({ has: page.locator('.active-card-item') });

        // Create New Idea Modal - Using exact class names from source code
        this.createIdeaModal = page.locator('.create-idea-modal');
        this.modalCloseButton = page.locator('.create-idea-modal svg').first(); // ArrowRight SVG icon
        this.modalCancelButton = page.locator('.create-idea-modal .text-violet-350.cursor-pointer');
        this.modalTitle = page.locator('.new-proposal-title').first();
        this.typeOfIdeaDropdown = this.createIdeaModal.locator('.mode-type').first();
        this.onFieldDecisionOption = this.createIdeaModal.getByText("ON-FIELD DECISION").first();
        this.positionOption = this.createIdeaModal.locator("//div[normalize-space(text())='POSITION']").first();
        this.titleInput = page.getByPlaceholder('Type a title for your idea').first();
        this.descriptionTextarea = page.getByPlaceholder('Tell us more about it...').first();
        this.ideaStageSelect = page.locator('.create-idea-modal').filter({ visible: true }).locator('.select-idea').first();
        this.votingStageSelect = page.locator('.create-idea-modal').filter({ visible: true }).locator('.select-vote').first();
        this.delayPostSelect = page.locator("//div[contains(@class,'create-idea-modal')]//div[contains(@class,'select-posted')]").first();
        this.submitButton = page.getByRole('button', { name: 'submit' }).first();

        // Confirmation Popup - SweetAlert2 standard selectors
        this.confirmPopup = page.locator('.swal2-popup');
        this.agreeButton = page.getByRole('button', { name: 'AGREE' }).first();
        this.cancelButton = page.getByRole('button', { name: 'Cancel' }).first();

        // Card Actions - Using filter for better specificity
        this.likeButton = page.getByRole('button', { name: 'Like' }).first();
        this.voteButton = page.getByRole('button', { name: 'Vote' }).first();

        this.viewDetailsButton = page.locator('button').filter({ hasText: /view details/i });
        this.viewLikesButton = page.locator('button').filter({ hasText: /view likes/i });
        this.viewVotesButton = page.locator('button').filter({ hasText: /view votes/i });
        this.countdown = page.locator("//span[contains(@id, 'card-item-')]").first();

        this.scheduledBadge = page.locator('text=/scheduled/i');
        this.positionBadge = page.locator('.text-white').filter({ hasText: /^position$/i });
        this.vetoBadge = page.locator('.text-\\[\\#DFAA11\\]').filter({ hasText: /veto/i });
        this.vetoHoldText = page.locator('.text-yellow-300').filter({ hasText: /veto hold/i });

        // Progress & Charts
        this.semiCircleChart = page.locator('canvas').first();
        this.percentageText = page.locator('.text-violet-200').first();
        this.approveLabel = page.locator('text=/approve/i');
        this.rejectLabel = page.locator('text=/reject/i');

        // Result Status - Using specific border colors from source code
        this.approvedBadge = page.locator('.border-green-500').filter({ hasText: /approved|let.*push.*it|let.*do.*it/i });
        this.rejectedBadge = page.locator('.border-rose-600').filter({ hasText: /rejected/i });
        this.vetoedBadge = page.locator('.border-yellow-600').filter({ hasText: /vetoed/i });
        this.lapsedBadge = page.locator('.border-gray-600').filter({ hasText: /lapsed/i });
        this.ruleOutedBadge = page.locator('.border-rose-600').filter({ hasText: /ruled out/i });

        // Loading - Ant Design Spin component
        this.loadingSpinner = page.locator('.ant-spin-spinning');

        // Filters and Search - Common AntD/Custom patterns
        this.searchInput = page.getByPlaceholder(/search|type to search/i).first();
        this.sortDropdown = page.locator('.ant-select').filter({ hasText: /sort by/i }).or(page.locator('.select-sort')).first();
        this.filterDropdown = page.locator('.ant-select').filter({ hasText: /filter by|category/i }).or(page.locator('.select-filter')).first();
    }

    async getSupportVoteCount(card: Locator): Promise<string> {
        // Find the "Support" or "Approve" count on the card
        // From PRD screenshot/logic, it's typically a number near the Approve label
        const voteCountLocator = card.locator('.text-green-500, .approve-count').first();
        return (await voteCountLocator.textContent()) || "0";
    }

    async getCurrentPercentage(title?: string): Promise<number> {
        // Fallback to 0 if we can't find a percentage. The text-violet-200 might have "See all Notifications" if not properly scoped.
        // We scope it to the modal body.
        const percentageEl = this.proposalDetailContainer.locator('.text-violet-200').first();
        if (await percentageEl.isVisible({timeout: 2000}).catch(()=>false)) {
            const text = await percentageEl.textContent() || "0%";
            const cleanNumber = text.replace(/[^0-9]/g, '');
            return parseInt(cleanNumber, 10) || 0;
        }
        return 0;
    }

    async getCurrentProposalSupportPercentage(): Promise<number> {
        // Since there is no explicit text percentage, we extract it directly from the Chart vectors
        const svg = this.proposalDetailContainer.locator('svg.apexcharts-svg').first();
        await svg.waitFor({ state: 'visible', timeout: 10000 });

        // Wait a frame for chart animations to settle
        await this.page.waitForTimeout(1000);

        // Get the last data point circle (representing current time on the timeline)
        const lastMarker = svg.locator('.apexcharts-marker').last();
        if (await lastMarker.count() === 0) {
            throw new Error("No chart markers (.apexcharts-marker) found. Data points might not be rendered.");
        }

        // Extract raw vector coordinates
        const cyAttr = await lastMarker.getAttribute('cy');
        const cy = parseFloat(cyAttr || '0');

        // The exact max height of the drawing grid corresponds to 0%. (y=0 is 100%)
        const bottomGridBorder = svg.locator('.apexcharts-grid-borders line').last();
        const maxYAttr = await bottomGridBorder.getAttribute('y1');
        const maxY = parseFloat(maxYAttr || '100'); // Prevent division by zero
        
        if (maxY === 0) return 0; // Guard against broken UI dimensions

        // Calculate mathematical percentage relative to the axis (0% to 100%)
        const percentage = Math.round((1 - (cy / maxY)) * 100);
        
        console.log(`[DEBUG] Chart calculation: marker_cy=${cy}, grid_max_y=${maxY} -> ${percentage}% (extracted from SVG graph)`);
        return percentage;
    }

    getCountdownLocator(card: Locator): Locator {
        return card.locator("span[id*='card-item-']").first();
    }

    /** J01-TC03: Returns the club name displayed on War Room header. */
    async getDisplayedClubName(): Promise<string> {
        await this.clubName.waitFor({ state: 'visible', timeout: 10000 });
        return (await this.clubName.textContent())?.trim() ?? '';
    }

    // Navigation Methods
    async gotoWarRoom() {
        await this.page.goto('/en/user-profile');
        await this.page.waitForLoadState('networkidle');
        await this.waitForSpinner();
    }

    // Validation Helpers
    get proposalDetailContainer() {
        return this.page.locator('.wapper-proposal-detail');
    }

    private async navigateWithRetry(cardLocatorFunc: () => Promise<Locator>): Promise<void> {
        let success = false;
        for (let i = 0; i < 3; i++) {
            const card = await cardLocatorFunc();
            await expect(card).toBeVisible();
            await card.scrollIntoViewIfNeeded();

            try {
                await card.locator('p.text-white').first().click();
            } catch (e: any) {
                 if (e.message.includes('not attached') || e.message.includes('detached')) {
                     await this.page.waitForTimeout(1000);
                     continue;
                 } else throw e;
            }

            const oopsModal = this.page.locator('.swal2-popup, [role="dialog"]').filter({ hasText: /oops|not found/i });
            const result = await Promise.race([
                this.proposalDetailContainer.waitFor({ state: 'visible', timeout: 4000 }).then(() => 'success'),
                oopsModal.waitFor({ state: 'visible', timeout: 4000 }).then(() => 'oops'),
                this.page.waitForTimeout(4000).then(() => 'timeout')
            ]).catch(() => 'timeout');
            
            if (result === 'oops' || await oopsModal.isVisible().catch(() => false)) {
                console.log(`⚠️ "OOPS! Not found" captured (delayed ES indexing). Refreshing...`);
                await this.page.reload();
                await this.page.waitForLoadState('networkidle');
                continue;
            }
            
            await this.proposalDetailContainer.waitFor({ state: 'visible' });
            success = true;
            break;
        }
        if (!success) throw new Error("Failed to open detail container after retries.");
    }

    async openIdeaDetails(title: string) {
        await this.navigateWithRetry(async () => await this.getProposalCardByTitle(title));
        await this.waitForSpinner();
    }

    /** Opens the first idea in the current list (e.g. after View All + My Ideas). Clicks VIEW DETAILS on first card. J06-TC08 */
    async openFirstIdeaInListView(): Promise<void> {
        const viewDetailsBtn = this.page.getByRole('button', { name: /view details/i }).first();
        await expect(viewDetailsBtn, 'At least one idea with VIEW DETAILS should be visible').toBeVisible({ timeout: 10000 });
        await viewDetailsBtn.scrollIntoViewIfNeeded();
        await viewDetailsBtn.click();
        await this.proposalDetailContainer.waitFor({ state: 'visible' });
        await this.waitForSpinner();
    }

    /** Opens the first lapsed idea in the current list (card with LAPSED badge). Clicks VIEW DETAILS on that card. J06-TC08 */
    async openFirstLapsedIdeaInListView(): Promise<void> {
        const lapsedCard = this.page.locator('.active-card-item').filter({ hasText: /lapsed/i }).first();
        await expect(lapsedCard, 'At least one lapsed idea should be visible in the list').toBeVisible({ timeout: 10000 });
        await lapsedCard.scrollIntoViewIfNeeded();
        const viewDetailsBtn = lapsedCard.getByRole('button', { name: /view details/i });
        await viewDetailsBtn.click();
        await this.proposalDetailContainer.waitFor({ state: 'visible' });
        await this.waitForSpinner();
    }

    async openIdeaDetailsByTitle(title: string) {
        const card = await this.getProposalCardByTitle(title);
        await expect(card, `Card with title "${title}" should be visible`).toBeVisible();
        await card.scrollIntoViewIfNeeded();

        // Specifically click the title text to open details (more reliable in some views)
        const titleElement = card.locator('p').filter({ hasText: title }).first();
        await titleElement.click();

        await this.proposalDetailContainer.waitFor({ state: 'visible', timeout: 15000 });
        await this.waitForSpinner();
    }

    async openIdeaEditModal(title: string) {
        const card = await this.getProposalCardByTitle(title);
        await expect(card, `Card with title "${title}" should be visible`).toBeVisible();
        await card.scrollIntoViewIfNeeded();

        const editBtn = card.getByRole('button', { name: /edit/i }).first();
        await expect(editBtn, `Edit button for card "${title}" should be visible`).toBeVisible();
        await editBtn.click();

        await this.titleInput.waitFor({ state: 'visible', timeout: 10000 });
        await this.waitForSpinner();
    }

    getDetailTitleElement(): Locator {
        // Based on user snippet: <h1 class="text-[24px] ...">New Idea - ...</h1>
        return this.proposalDetailContainer.locator('h1.text-\\[24px\\]');
    }

    getDetailDescriptionElement(): Locator {
        // Based on user snippet: <p class="text-[17px] ...">Description...</p>
        return this.proposalDetailContainer.locator('p.text-\\[17px\\]').first();
    }

    // Comment section in proposal detail (J06-TC06: Post and View Comments on Idea)
    private readonly commentInputWaitTimeout = 15000;

    /**
     * Comment bar container: div with shadow-top + px-8 containing "Leave a comment" input, or bg-purple-950.
     * Tries inside proposal detail first, then page (comment bar may be in a fixed/portal outside .wapper-proposal-detail).
     */
    getCommentSectionContainer(): Locator {
        const withShadowTop = this.page.locator('div[class*="shadow-top"][class*="px-8"]').filter({
            has: this.page.getByPlaceholder('Leave a comment')
        }).first();
        const withBg = this.page.locator('div[class*="bg-purple-950"]').filter({
            has: this.page.getByPlaceholder('Leave a comment')
        }).first();
        return withShadowTop.or(withBg).first();
    }

    getCommentInputInProposalDetail(): Locator {
        const section = this.getCommentSectionContainer();
        return section.getByPlaceholder('Leave a comment');
    }

    getCommentSubmitButtonInProposalDetail(): Locator {
        const section = this.getCommentSectionContainer();
        // Send icon: div with rounded-full and svg (disabled = bg-gray-800 cursor-not-allowed)
        const sendDiv = section.locator('div[class*="rounded-full"]').filter({ has: this.page.locator('svg') }).first();
        const buttonSend = section.locator('button[aria-label*="send" i], button[title*="send" i], button[aria-label*="post" i]');
        const textBtn = section.locator('button').filter({ hasText: /^(Post|Comment|Submit|Send)$/i });
        return sendDiv.or(buttonSend.first()).or(textBtn.first()).first();
    }

    async typeCommentInProposalDetail(text: string): Promise<void> {
        const section = this.getCommentSectionContainer();
        await section.waitFor({ state: 'visible', timeout: this.commentInputWaitTimeout });
        const input = this.getCommentInputInProposalDetail();
        await input.waitFor({ state: 'visible', timeout: this.commentInputWaitTimeout });
        // Scroll detail panel to bottom so comment bar is in view (ApexCharts SVG above can intercept clicks)
        await this.proposalDetailContainer.evaluate((el) => el.scrollTo({ top: el.scrollHeight, behavior: 'instant' }));
        await input.scrollIntoViewIfNeeded();
        // Use fill() then press spaces to trigger React state updates
        await input.focus();
        await input.fill(text);
        await input.pressSequentially(' ', { delay: 20 });
        await input.press('Backspace');
        await this.page.waitForTimeout(500); // give React time to update the UI
    }

    async submitCommentInProposalDetail(): Promise<void> {
        const btn = this.getCommentSubmitButtonInProposalDetail();
        await btn.waitFor({ state: 'visible', timeout: this.commentInputWaitTimeout });
        await btn.scrollIntoViewIfNeeded();
        // Try Enter key
        await this.getCommentInputInProposalDetail().press('Enter');
        // Try clicking button
        await btn.click({ force: true });
        await this.page.waitForTimeout(2000); // give time for network req
    }

    getCommentItemByTextInProposalDetail(commentText: string): Locator {
        // Comment body is rendered in p/div/span; avoid matching the comment input; match visible only
        return this.proposalDetailContainer.locator('p, div, span').filter({ hasText: commentText, visible: true }).first();
    }

    async waitForCommentVisibleInProposalDetail(commentText: string): Promise<void> {
        // Comment body is in p/div/span (not in input); match visible only to avoid hidden/offscreen elements
        const commentBody = this.proposalDetailContainer.locator('p, div, span').filter({ hasText: commentText, visible: true }).first();
        await commentBody.waitFor({ state: 'visible', timeout: this.commentInputWaitTimeout });
        await commentBody.scrollIntoViewIfNeeded();
    }

    async hasCommentWithAuthorAndTimestampInProposalDetail(commentText: string): Promise<boolean> {
        const commentBody = this.proposalDetailContainer.locator('p, div, span').filter({ hasText: commentText, visible: true }).first();
        const isCommentVisible = await commentBody
            .waitFor({ state: 'visible', timeout: this.commentInputWaitTimeout })
            .then(() => true)
            .catch(() => false);
        if (!isCommentVisible) return false;
        // Look for metadata near the comment (sibling/parent context): e.g. "2m ago", "by username", "@user"
        const commentContainer = commentBody.locator('xpath=..');
        const hasMeta = await commentContainer.getByText(/\d+\s*(m|min|h|hour|d|day).*ago|by\s+\w+|@\w+/i).first().isVisible().catch(() => false);
        return hasMeta;
    }

    /** Clears the comment input in proposal detail. J06-TC08 */
    async clearCommentInputInProposalDetail(): Promise<void> {
        const input = this.getCommentInputInProposalDetail();
        await input.waitFor({ state: 'visible', timeout: this.commentInputWaitTimeout });
        await input.clear();
    }

    /** Returns true if the send comment button is disabled (empty comment: bg-gray-800 cursor-not-allowed). J06-TC08 */
    async isCommentSubmitButtonDisabled(): Promise<boolean> {
        const btn = this.getCommentSubmitButtonInProposalDetail();
        await btn.waitFor({ state: 'visible', timeout: this.commentInputWaitTimeout });
        const hasDisabledClass = await btn.evaluate((el) => {
            const classList = el.className?.toString?.() ?? '';
            return /cursor-not-allowed|bg-gray-800/.test(classList);
        }).catch(() => false);
        return hasDisabledClass;
    }

    /** Locator for comment validation/API error (inline or toast). J06-TC08 */
    getCommentValidationErrorInProposalDetail(): Locator {
        return this.proposalDetailContainer
            .getByText(/required|cannot be empty|this field may not be blank|comment.*error|invalid|too long|max.*character/i)
            .or(this.page.getByRole('alert').filter({ hasText: /required|empty|invalid|error|400/i }))
            .first();
    }

    /** Locator for the "OOPS! This field may not be blank." error modal (e.g. after submitting spaces-only comment). J06-TC08 */
    getCommentBlankFieldErrorPopup(): Locator {
        return this.page.getByRole('dialog', { name: /OOPS|error/i })
            .or(this.page.locator('[class*="modal"], [role="alertdialog"]').filter({ hasText: /this field may not be blank|OOPS/i }))
            .or(this.page.getByText(/this field may not be blank/i))
            .first();
    }

    /** Locator for the "OOPS! Ensure this field has no more than 255 characters." error modal (long comment). J06-TC08 */
    getCommentMaxLengthErrorPopup(): Locator {
        return this.page.getByRole('dialog', { name: /OOPS|error/i })
            .or(this.page.locator('[class*="modal"], [role="alertdialog"]').filter({ hasText: /no more than 255 characters|OOPS/i }))
            .or(this.page.getByText(/ensure this field has no more than 255 characters/i))
            .first();
    }

    /** Locator for "OOPS! You are not allowed to create comments in this case." modal (lapsed/vetoed/rejected proposal). J06-TC08 */
    getCommentNotAllowedMessageInProposalDetail(): Locator {
        const exactMessage = /you are not allowed to create comments in this case/i;
        return this.page
            .getByRole('dialog', { name: /OOPS|error/i })
            .or(this.page.locator('[class*="modal"], [role="alertdialog"]').filter({ hasText: exactMessage }))
            .or(this.page.getByText(exactMessage))
            .or(this.proposalDetailContainer.getByText(/not allowed to create comments|commenting is not allowed|comments are closed/i))
            .or(this.page.getByRole('alert').filter({ hasText: /not allowed.*comment|comments/i }))
            .first();
    }

    /** Opens a proposal in Results Stage by clicking the card title. J06-TC08 */
    async openProposalInResultsStage(title: string): Promise<void> {
        const card = await this.getProposalCardInStage(title, 'Results Stage');
        await expect(card).toBeVisible();
        await card.scrollIntoViewIfNeeded();
        const titleArea = card.locator('p.text-white').first();
        await titleArea.click();
        await this.proposalDetailContainer.waitFor({ state: 'visible' });
    }

    /** Opens the first proposal in Results Stage (e.g. existing lapsed/rejected). J06-TC08 */
    async openFirstProposalInResultsStage(): Promise<void> {
        const card = this.resultsStage.locator(this.proposalCards).first();
        await expect(card, 'At least one proposal should exist in Results Stage').toBeVisible({ timeout: 10000 });
        await card.scrollIntoViewIfNeeded();
        const titleArea = card.locator('p.text-white').first();
        await titleArea.click();
        await this.proposalDetailContainer.waitFor({ state: 'visible' });
    }

    /** Dismisses the visible OOPS/error dialog (clicks close X). J06-TC08 */
    async dismissErrorPopup(): Promise<void> {
        const dialog = this.page.getByRole('dialog').first();
        await dialog.waitFor({ state: 'visible', timeout: 5000 });
        const closeBtn = dialog.getByRole('button', { name: /close|x/i }).or(dialog.locator('button').first());
        await closeBtn.first().click();
    }

    /** Returns true if comment input is disabled or comment section is restricted (e.g. guest). J06-TC08 */
    async isCommentInputDisabledOrRestricted(): Promise<boolean> {
        const section = this.getCommentSectionContainer();
        const sectionVisible = await section.isVisible().catch(() => false);
        if (!sectionVisible) return true;
        const input = this.getCommentInputInProposalDetail();
        const disabled = await input.getAttribute('disabled').then((v) => v !== null).catch(() => false);
        const readonly = await input.getAttribute('readonly').then((v) => v !== null).catch(() => false);
        return disabled || readonly;
    }

    /** Returns true if a restriction/403-style error is visible (e.g. after guest tries to comment). J06-TC08 */
    async hasCommentRestrictionError(): Promise<boolean> {
        const restriction = this.page.getByText(/restricted|permission|403|guest.*comment|sign in|log in to comment/i).first();
        return restriction.isVisible().catch(() => false);
    }

    /** Locator for guest "OOPS! You do not have permission to access this resource." popup. J06-TC08 */
    getGuestPermissionDeniedPopup(): Locator {
        return this.page
            .getByRole('dialog', { name: /OOPS|error/i })
            .or(this.page.locator('[class*="modal"], [role="alertdialog"]').filter({ hasText: /do not have permission to access this resource/i }))
            .or(this.page.getByText(/you do not have permission to access this resource/i))
            .first();
    }

    async hasEditButtonInDetails(): Promise<boolean> {
        // Check for edit icon/button inside the details container
        const editButton = this.proposalDetailContainer.locator('.anticon-edit, button:has-text("Edit")');
        return await editButton.isVisible();
    }

    async hasEditButton(card: Locator): Promise<boolean> {
        // Look for edit icon/button. Common in AntD is 'anticon-edit' or button with 'Edit'
        const editButton = card.locator('.anticon-edit, button:has-text("Edit")');
        return await editButton.isVisible();
    }

    // Proposal Card Methods
    async getProposalCardByTitle(title: string): Promise<Locator> {
        // Card structure: div.active-card-item (id="card-item-*-container") with title in inner <p>
        return this.page.locator('div.active-card-item').filter({ hasText: title }).first();
    }

    async getProposalCardInStage(title: string, stageName: string): Promise<Locator> {
        let stageLocator: Locator;

        switch (stageName) {
            case 'Ideas Stage':
                stageLocator = this.ideasStage;
                break;
            case 'Voting Stage':
                stageLocator = this.votingStage;
                break;
            case 'Results Stage':
            case 'Results': // Alias for user friendliness
                stageLocator = this.resultsStage;
                break;
            case 'Actions Stage':
                stageLocator = this.actionsStage;
                break;
            default:
                return this.getProposalCardByTitle(title);
        }

        // Check if the stage container even exists on this page (e.g., might be on a View All page instead of Dashboard)
        const stageExists = await stageLocator.isVisible().catch(() => false);
        if (!stageExists) {
            // If the specific stage container doesn't exist, we fallback to searching the whole page
            return this.getProposalCardByTitle(title);
        }

        return stageLocator.locator(this.proposalCards).filter({ hasText: title }).first();
    }

    async likeProposal(title: string) {
        const card = await this.getProposalCardByTitle(title);
        await expect(card).toBeVisible();

        // Click "Like here" button on the card
        const likeHereBtn = card.getByRole('button', { name: 'Like here' });
        await likeHereBtn.click();

        // Wait for modal detail
        await this.proposalDetailContainer.waitFor({ state: 'visible' });

        // Click "Like" button in modal
        // Use a specific locator for the Like button in the modal to avoid ambiguity
        const likeBtn = this.proposalDetailContainer.getByRole('button', { name: 'LIKE', exact: true });
        await likeBtn.click();

        // Confirm "Agree"
        await this.agreeButton.waitFor({ state: 'visible' });
        await this.agreeButton.click();

        // Wait for success toast/message (Case insensitive match)
        // User screenshot shows "YOU LIKED THIS IDEA"
        const successMessage = this.page.getByText(/you liked this idea/i);
        await expect(successMessage).toBeVisible();
    }

    async voteProposal(title: string, action: 'Support' | 'Reject') {
        const card = await this.getProposalCardByTitle(title);
        await expect(card).toBeVisible();

        // If cast votes, the button might be "View Votes" or "Vote here"
        const voteBtn = card.getByRole('button', { name: /vote.*here|view votes/i });
        await voteBtn.click();

        // Wait for modal detail
        await this.proposalDetailContainer.waitFor({ state: 'visible' });

        // Click "SUPPORT" or "REJECT" button in modal
        // Using title attribute or text with case-insensitivity as per HTML snippet
        const actionBtn = this.proposalDetailContainer.locator('button').filter({
            hasText: new RegExp(`^${action}$`, 'i')
        }).or(this.proposalDetailContainer.locator(`button[title="${action.toLowerCase()}"]`)).first();

        await actionBtn.click();

        // Confirm "Agree"
        await this.agreeButton.waitFor({ state: 'visible' });
        await this.agreeButton.click();

        // Wait for success toast
        // User logic usually shows something like "YOU VOTED ..."
        if (action == 'Support') {
            const successMessage = this.page.getByText(/you voted to support this proposal/i);
            await expect(successMessage, 'Success message "Voted to support" should be visible').toBeVisible();
        } else {
            const successMessage = this.page.getByText(/you voted to reject this proposal/i);
            await expect(successMessage, 'Success message "Voted to reject" should be visible').toBeVisible();
        }
    }

    /** Opens the proposal detail by clicking the action button. */
    async openProposalInVoteStage(title: string) {
        await this.navigateWithRetry(async () => await this.getProposalCardInStage(title, 'Voting Stage'));
    }

    /** Opens a card detail by clicking its title area; falls back to clicking the card itself. Waits for the detail container to become visible. */
    async openCardDetailIfNeeded(card: Locator): Promise<void> {
        const titleArea = card.locator('p.text-white').first();
        if (await titleArea.isVisible().catch(() => false)) {
            await titleArea.click({ force: true });
        } else {
            await card.click({ force: true });
        }
        await this.proposalDetailContainer.waitFor({ state: 'visible', timeout: 10000 });
    }

    /** Returns true if Support and Reject vote buttons are visible in the proposal detail. J06-TC07 */
    async hasVoteButtonsInDetail(): Promise<boolean> {
        // Buttons use title="support" and title="reject" (lowercase): <button type="button" title="support">...
        const supportBtn = this.proposalDetailContainer.locator('button[title="support"]');
        const rejectBtn = this.proposalDetailContainer.locator('button[title="reject"]');
        return (await supportBtn.isVisible().catch(() => false)) && (await rejectBtn.isVisible().catch(() => false));
    }

    /** Returns true if vote UI is visible: either Support/Reject buttons or "You voted in support/reject" text. J06-TC07 */
    async hasVoteUIInDetail(): Promise<boolean> {
        const hasButtons = await this.hasVoteButtonsInDetail();
        if (hasButtons) return true;
        const votedText = this.proposalDetailContainer.getByText('You voted in', { exact: false });
        return votedText.isVisible().catch(() => false);
    }

    async fillIdeaForm(ideaData: any) {
        // Fill form using WarRoomPage helper methods
        const now = new Date();
        const formattedDate = `${(now.getMonth() + 1).toString().padStart(2, '0')}${now.getDate().toString().padStart(2, '0')} ${now.getHours().toString().padStart(2, '0')}${now.getMinutes().toString().padStart(2, '0')}${now.getSeconds().toString().padStart(2, '0')}`;

        // Use existing title or default to 'Idea', append date, and truncate to max 20 characters 
        const baseTitle = ideaData.title || 'Idea';
        ideaData.title = `${baseTitle}-${formattedDate}`.substring(0, 20);

        await this.titleInput.fill(ideaData.title);
        await this.descriptionTextarea.fill(ideaData.description);

        // Select Durations using the refined helper
        await this.selectDuration(this.ideaStageSelect, ideaData.ideaStageDuration);
        await this.page.getByText("Idea Stage", { exact: true }).first().click();
        await this.selectDuration(this.votingStageSelect, ideaData.votingStageDuration);
        await this.page.getByText("Voting Stage", { exact: true }).first().click();

        // Handle Scheduling (When It Will Be Posted)
        if (ideaData.delayPost && ideaData.delayPost.toLowerCase() !== 'now') {
            await this.selectPostedTime(ideaData.delayPost);
        }
    }

    async selectPostedTime(value: string) {
        await this.delayPostSelect.scrollIntoViewIfNeeded();
        await this.delayPostSelect.click();

        // The options appear in a dropdown. The screenshot shows text like "In an hours", "In two hours"
        const option = this.page.locator('.create-idea-modal').getByText(value, { exact: false }).filter({ visible: true }).first();
        await option.waitFor({ state: 'visible', timeout: 5000 });
        await option.click();

        // After selecting, we must click "SET TIME"
        await this.page.getByText("Set Time").click();

        // Brief wait for dropdown/modal transition 
        await this.page.waitForTimeout(500);
    }

    async selectDuration(container: Locator, value: string) {
        const [durationTime, durationUnit] = value.split(/\s+/);

        // 1. Click to open the picker (standard Ant Design Select wrapper, custom dropdownRender)
        await container.locator('.ant-select-selector').scrollIntoViewIfNeeded();
        await container.locator('.ant-select-selector').click();

        // Target the active dropdown portal
        const activeDropdown = this.page.locator('.ant-select-dropdown').filter({ visible: true }).last();

        // Helper to click an option robustly via JS evaluation
        const clickOption = async (loc: Locator) => {
            await loc.evaluate((el: HTMLElement) => {
                el.scrollIntoView({ block: 'center' });
                el.click();
            });
        };

        // 2. Wait for the dual-column picker to be fully visible using the 'Minutes' option inside the portal
        const minutesOption = activeDropdown.getByText('Minutes', { exact: true });
        await minutesOption.waitFor({ state: 'visible', timeout: 5000 });

        // 3. Select numeric column value
        const numberOption = activeDropdown.getByText(new RegExp(`^${durationTime}$`), { exact: true }).first();
        await clickOption(numberOption);

        // 4. Select unit column value
        const unitOption = activeDropdown.getByText(new RegExp(`^${durationUnit}$`, 'i')).first();
        await clickOption(unitOption);

        // 5. Close the picker explicitly
        // Can click the modal title, or just click the dropdown box again to close it
        await this.modalTitle.click({ force: true });
        
        // 6. Wait for the popup to disappear completely so the next picker can open cleanly!
        await minutesOption.waitFor({ state: 'hidden', timeout: 5000 }).catch(() => {});
        await this.page.waitForTimeout(500);
    }


    async clickStageViewAll(stageName: string) {
        let stageLocator: Locator;
        switch (stageName) {
            case 'Ideas Stage':
            case 'Ideas':
                stageLocator = this.ideasStage;
                break;
            case 'Voting Stage':
            case 'Voting':
                stageLocator = this.votingStage;
                break;
            case 'Results Stage':
            case 'Results':
                stageLocator = this.resultsStage;
                break;
            case 'Actions Stage':
            case 'Actions':
                stageLocator = this.actionsStage;
                break;
            default:
                throw new Error(`Unknown stage name: ${stageName}`);
        }

        // Target the actual button 
        const viewAllBtn = stageLocator.locator('button').filter({ hasText: /View All/i }).first();
        await viewAllBtn.scrollIntoViewIfNeeded();
        // Click without force first to ensure natural event bubbling, with a fallback
        await viewAllBtn.click().catch(async () => await viewAllBtn.click({ force: true }));

        // Wait to actually load the new View
        await this.page.waitForLoadState('domcontentloaded');
        await this.waitForSpinner();
        await this.page.waitForTimeout(2000); // Wait for React hydration / default tab fetch
    }

    async clickTab(tabName: string) {
        // Build a robust locator that covers the usual AntD and standard ARIA tabs
        const strictPattern = new RegExp(`^\\s*${tabName}\\s*$`, 'i');
        const loosePattern = new RegExp(tabName, 'i');
        
        let tab = this.page.locator('.ant-tabs-tab, [role="tab"], .tab').filter({ hasText: strictPattern }).first()
            .or(this.page.locator('.ant-tabs-tab, [role="tab"], .tab').filter({ hasText: loosePattern }).first())
            .or(this.page.getByText(strictPattern).filter({ visible: true }).last())
            .or(this.page.getByText(loosePattern).filter({ visible: true }).last());
            
        await tab.waitFor({ state: 'visible', timeout: 15000 }).catch(() => {
            throw new Error(`Tab "${tabName}" not found after 15s wait.`);
        });

        // Use force to prevent hanging if obscured by an invisible overlay, 
        // and a timeout so we fail quickly rather than hanging for 30 seconds.
        try {
            await tab.scrollIntoViewIfNeeded();
            await tab.click({ force: true, timeout: 5000 });
        } catch (e) {
            // Fallback for Element is outside of the viewport
            await tab.dispatchEvent('click');
        }

        // Wait for active state (if it has ant class)
        // Only verify class if it's an Ant tab, otherwise just wait a bit
        if (await tab.getAttribute('class').then(c => c?.includes('ant-tabs-tab'))) {
            await expect(tab).toHaveClass(/ant-tabs-tab-active/, { timeout: 10000 });
        }

        // Wait for content to potentially load/change
        await this.waitForSpinner();
    }

    async verifyIdeaStatusInMyIdeas(title: string, status: string) {
        // 1. Find the card by title
        const cardSelector = '.active-card-item';
        const card = this.page.locator(cardSelector).filter({ hasText: title }).first();

        await expect(card).toBeVisible({ timeout: 10000 });

        // 2. Verify status
        const statusLocator = card.getByText(status, { exact: false }).first();
        await expect(statusLocator).toBeVisible();
    }

    async verifyIdeaStatusInStage(title: string, status: string, stageName: string) {
        // Find stage container - handle both quoted and unquoted names
        const stage = stageName.replace(/"/g, '');
        const card = await this.getProposalCardInStage(title, stage);
        await expect(card, `Idea "${title}" should be visible in "${stage}"`).toBeVisible();

        // Find the status badge on the card
        // Some badges are text-transform: uppercase, so regex 'i' is safer
        const statusBadge = card.locator('span, div, p').filter({ hasText: new RegExp(status, 'i') }).first();
        await expect(statusBadge, `Status "${status}" should be present on card`).toBeVisible();
    }

    async checkAlreadyVoted(title: string) {
        const card = await this.getProposalCardByTitle(title);
        await expect(card).toBeVisible();

        // If already voted, the button text changes from "Vote here" to "View Votes"
        const voteBtn = card.getByRole('button', { name: /view votes|vote.*here/i });

        // Use click({force: true}) if it's protected by some overlay
        await voteBtn.click();

        // Wait for modal detail
        await this.proposalDetailContainer.waitFor({ state: 'visible' });

        // Verify "YOU VOTED IN" message
        const votedText = this.proposalDetailContainer.getByText(/YOU VOTED IN|ALREADY VOTED/i);
        await expect(votedText).toBeVisible();

        // Verify voting buttons are hidden
        const supportBtn = this.proposalDetailContainer.getByRole('button', { name: 'SUPPORT', exact: true });
        const rejectBtn = this.proposalDetailContainer.getByRole('button', { name: 'REJECT', exact: true });

        await expect(supportBtn).toBeHidden();
        await expect(rejectBtn).toBeHidden();
    }

    async verifyMembershipModal(expectedTitle: string) {
        // Use case-insensitive regex to find the title text anywhere
        const titlePattern = new RegExp(expectedTitle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
        const modalTitle = this.page.getByText(titlePattern).first();

        await expect(modalTitle).toBeVisible({ timeout: 10000 });

        // Verify body text
        const bodyLocator = this.page.getByText("Become a Sports Heist Member to vote on Proposals", { exact: false }).first();
        await expect(bodyLocator).toBeVisible();
    }

    async searchIdea(query: string) {
        await this.searchInput.fill(query);
        await this.page.keyboard.press('Enter');
        await this.waitForSpinner();
    }

    async filterBy(option: string) {
        const filterBtn = this.page.getByRole('button', { name: 'Filter' });
        await filterBtn.waitFor({ state: 'visible', timeout: 5000 });
        await filterBtn.click();

        // Wait dynamically for the option item to appear (it could be an Ant Menu, Headless UI listbox, or generic div)
        const optionItem = this.page.locator('.ant-dropdown-menu-item, .ant-select-item-option-content, [role="option"], li, button, a')
            .filter({ hasText: new RegExp(`^${option}$`, 'i') })
            .filter({ visible: true })
            .first()
            .or(this.page.getByText(new RegExp(`^${option}$`, 'i')).filter({ visible: true }).first());
            
        await optionItem.first().waitFor({ state: 'visible', timeout: 5000 });
        await optionItem.first().click({ force: true });
        await this.waitForSpinner();
    }

    async sortBy(option: string) {
        const sortBtn = this.page.getByRole('button', { name: 'Sort' });
        await sortBtn.waitFor({ state: 'visible', timeout: 5000 });
        await sortBtn.click();

        const optionItem = this.page.locator('.ant-dropdown-menu-item, .ant-select-item-option-content, [role="option"], li, button, a')
            .filter({ hasText: new RegExp(`^${option}$`, 'i') })
            .filter({ visible: true })
            .first()
            .or(this.page.getByText(new RegExp(`^${option}$`, 'i')).filter({ visible: true }).first());

        await optionItem.first().waitFor({ state: 'visible', timeout: 5000 });
        await optionItem.first().click({ force: true });
        await this.waitForSpinner();
    }
}