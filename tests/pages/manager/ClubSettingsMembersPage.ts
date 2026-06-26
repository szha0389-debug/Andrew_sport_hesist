import { Page, Locator, expect } from '@playwright/test';

export class ClubSettingsMembersPage {
    readonly page: Page;

    readonly viewUserTitle: Locator;
    readonly memberOptionsButton: Locator;
    readonly loadingSpinner: Locator;

    constructor(page: Page) {
        this.page = page;

        this.viewUserTitle = page.getByText(/VIEW USER/i).first();

        // The "..." (ellipsis) dropdown trigger inside the VIEW USER drawer header
        this.memberOptionsButton = page.locator('a.ant-dropdown-trigger')
            .filter({ visible: true })
            .last();

        this.loadingSpinner = page.locator('.ant-spin-spinning, .ngx-spinner-overlay');
    }

    async waitForPageLoad() {
        await this.loadingSpinner.waitFor({ state: 'hidden', timeout: 30000 }).catch(() => { });
        await this.page.waitForLoadState('networkidle');
        
        // Staging occasionally throws transient 500s on the Club Settings page which opens a sweetalert modal. 
        // We will dismiss it here so it doesn't intercept pointer events.
        const failModalCloseButton = this.page.locator('.swal2-popup').getByRole('button', { name: /close/i })
            .or(this.page.locator('.swal2-confirm'))
            .or(this.page.locator('[role="dialog"]').getByRole('button', { name: /close/i })).first();
        if (await failModalCloseButton.isVisible({ timeout: 2000 }).catch(() => false)) {
            await failModalCloseButton.click({ force: true });
            await this.page.waitForTimeout(500);
        }
    }

    /**
     * Find a member by email and open their VIEW USER drawer.
     * Searches by email for uniqueness — avoids duplicate display-name matches.
     */
    async findAndOpenMemberByEmail(email: string) {
        await this.waitForPageLoad();

        const searchSelectors = [
            'input[placeholder*="Search" i]',
            'input[placeholder*="Email" i]',
            'input[placeholder*="Filter" i]',
            'input[placeholder*="Name" i]',
            'input[placeholder*="Member" i]',
            'input[type="search"]',
        ];

        for (const sel of searchSelectors) {
            const input = this.page.locator(sel).filter({ visible: true }).first();
            if (await input.isVisible({ timeout: 2000 }).catch(() => false)) {
                await input.fill(email);
                await this.page.waitForTimeout(1000);
                break;
            }
        }

        // Target leaf elements only to avoid matching the full-page container div
        const emailEl = this.page.locator('span, td, p, a')
            .filter({ hasText: new RegExp(email.replace(/[+.]/g, '\\$&'), 'i') })
            .filter({ visible: true })
            .first();

        if (await emailEl.count() > 0) {
            await emailEl.waitFor({ state: 'visible', timeout: 15000 });
            await emailEl.click();
        } else {
            const rowEl = this.page.locator(
                'table tbody tr, .ant-table-row, .ant-list-item, [role="row"]'
            )
                .filter({ hasText: new RegExp(email.replace(/[+.]/g, '\\$&'), 'i') })
                .filter({ visible: true })
                .first();

            await rowEl.waitFor({ state: 'visible', timeout: 15000 });
            await rowEl.click();
        }

        await this.viewUserTitle.waitFor({ state: 'visible', timeout: 10000 });
    }

    /**
     * Click the "..." (3-dot) options button in the VIEW USER drawer
     */
    async clickOptionsButton() {
        await this.memberOptionsButton.waitFor({ state: 'visible', timeout: 10000 });
        await this.memberOptionsButton.click();
        await this.page.waitForTimeout(500);
    }

    /**
     * Returns true if the VIEW USER drawer shows the account is already restricted.
     */
    async isAccountAlreadyRestricted(): Promise<boolean> {
        const restrictedBadge = this.page
            .locator('.ant-drawer-content, .ant-modal-content, [class*="drawer"], [class*="modal"]')
            .filter({ hasText: /VIEW USER/i })
            .locator('text=/restricted/i')
            .filter({ visible: true })
            .first();
        return await restrictedBadge.isVisible({ timeout: 3000 }).catch(() => false);
    }

    /**
     * Click the confirmation button after selecting "Restrict Account".
     * Tries the most specific selector first, falling back progressively.
     */
    async confirmRestrictionIfPrompted() {
        await this.page.waitForTimeout(800);

        const restrictBtn = this.page.getByRole('button', { name: /^restrict$/i })
            .filter({ visible: true })
            .first();

        if (await restrictBtn.isVisible({ timeout: 8000 }).catch(() => false)) {
            await restrictBtn.click();
            return;
        }

        const swalConfirm = this.page.locator('.swal2-confirm').filter({ visible: true }).first();
        if (await swalConfirm.isVisible({ timeout: 5000 }).catch(() => false)) {
            await swalConfirm.click();
            return;
        }

        const antPrimary = this.page.locator(
            '.ant-modal-confirm .ant-btn-primary, .ant-popconfirm .ant-btn-primary, .ant-modal-footer .ant-btn-primary'
        ).filter({ visible: true }).first();
        if (await antPrimary.isVisible({ timeout: 5000 }).catch(() => false)) {
            await antPrimary.click();
            return;
        }

        const fallbackBtn = this.page.locator('button')
            .filter({ hasText: /^(yes|confirm|ok|okay)$/i })
            .filter({ visible: true })
            .first();
        if (await fallbackBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
            await fallbackBtn.click();
            return;
        }

        console.log('No restriction confirmation dialog found; assuming action applied directly.');
    }
}

export class ClubProposalsPage {
    readonly page: Page;

    readonly newProposalButton: Locator;
    readonly votingTypeModal: Locator;
    readonly formPanel: Locator;
    readonly typeOfProposalSelect: Locator;
    readonly yourProposalTextarea: Locator;
    readonly descriptionTextarea: Locator;
    readonly startDateInput: Locator;
    readonly startTimeInput: Locator;
    readonly endDateInput: Locator;
    readonly endTimeInput: Locator;
    readonly addOptionButton: Locator;
    readonly publishButton: Locator;
    readonly failModal: Locator;
    readonly failModalMessage: Locator;
    readonly failModalCloseButton: Locator;
    readonly scheduledIndicator: Locator;
    readonly loadingSpinner: Locator;

    constructor(page: Page) {
        this.page = page;

        this.newProposalButton = page.getByRole('button', { name: /new proposal/i });

        this.votingTypeModal = page.locator('div').filter({ hasText: /choose voting type/i })
            .filter({ visible: true }).first();

        this.formPanel = page.locator('div').filter({ hasText: /create proposal for multiple options/i })
            .filter({ visible: true }).first();

        this.typeOfProposalSelect = page.locator('.ant-select').filter({ hasText: /select a type/i }).first();

        this.yourProposalTextarea = page.getByPlaceholder('Write the question members will answer by ranking the options created below');

        this.descriptionTextarea = page.locator('#description');

        this.startDateInput = page.locator('.ant-picker').filter({ has: page.getByPlaceholder('Start date') }).first()
            .or(page.locator('.ant-picker').first());
        this.startTimeInput = page.locator('.ant-picker').filter({ has: page.getByPlaceholder('Start time') }).first()
            .or(page.locator('.ant-picker').nth(1));
        this.endDateInput = page.locator('.ant-picker').filter({ has: page.getByPlaceholder('End date') }).first()
            .or(page.locator('.ant-picker').nth(2));
        this.endTimeInput = page.locator('.ant-picker').filter({ has: page.getByPlaceholder('End time') }).first()
            .or(page.locator('.ant-picker').nth(3));

        this.addOptionButton = page.getByRole('button', { name: /add option/i })
            .or(page.locator('button').filter({ hasText: /\+\s*option|\+\s*add/i }))
            .first();

        this.publishButton = page.locator('[role="dialog"]').getByRole('button', { name: /^publish$/i });

        this.failModal = page.locator('.swal2-popup');
        this.failModalMessage = page.locator('.swal2-html-container');
        this.failModalCloseButton = page.locator('.swal2-confirm').or(page.getByRole('button', { name: /close/i })).first();

        this.scheduledIndicator = page.locator('span, div, .ant-tag').filter({ hasText: /scheduled/i }).first();

        this.loadingSpinner = page.locator('.ant-spin-spinning');
    }

    async goto() {
        await this.page.goto('/en/club-proposals', { waitUntil: 'networkidle' });
        await this.loadingSpinner.waitFor({ state: 'hidden', timeout: 30000 }).catch(() => { });
    }

    async clickNewProposalAndSelectType(type: string = 'Multiple options') {
        await this.newProposalButton.waitFor({ state: 'visible', timeout: 15000 });
        await this.newProposalButton.click();
        await this.selectVotingType(type);
        await this.yourProposalTextarea.waitFor({ state: 'visible', timeout: 15000 });
    }

    async selectVotingType(type: string) {
        await this.votingTypeModal.waitFor({ state: 'visible', timeout: 10000 });

        const card = this.page.locator('div').filter({ hasText: new RegExp(type, 'i') })
            .filter({ visible: true }).last();
        await card.waitFor({ state: 'visible', timeout: 10000 });
        await card.click();

        await this.votingTypeModal.waitFor({ state: 'hidden', timeout: 10000 }).catch(() => { });
        await this.page.waitForTimeout(800);
    }

    async selectProposalType(typeName: string) {
        await this.typeOfProposalSelect.click();
        await this.page.waitForTimeout(300);
        const option = this.page.locator('.ant-select-item-option').filter({ hasText: typeName }).first();
        await option.waitFor({ state: 'visible', timeout: 5000 });
        await option.click();
    }

    async fillProposalContent(question: string, description: string) {
        await this.yourProposalTextarea.waitFor({ state: 'visible', timeout: 10000 });

        if (await this.typeOfProposalSelect.isVisible({ timeout: 3000 }).catch(() => false)) {
            await this.typeOfProposalSelect.click();
            await this.page.waitForTimeout(300);
            const firstOption = this.page.locator('.ant-select-item-option').first();
            if (await firstOption.isVisible({ timeout: 3000 }).catch(() => false)) {
                await firstOption.click();
                await this.page.waitForTimeout(200);
            }
        }

        await this.yourProposalTextarea.fill(question);

        if (await this.descriptionTextarea.isVisible({ timeout: 3000 }).catch(() => false)) {
            await this.descriptionTextarea.fill(description);
        }
    }

    private async scrollDialogToTop() {
        await this.page.evaluate(() => {
            const dialog = document.querySelector('[role="dialog"]');
            if (!dialog) return;
            dialog.querySelectorAll('*').forEach((el) => {
                const style = window.getComputedStyle(el);
                if ((style.overflow === 'auto' || style.overflow === 'scroll' ||
                     style.overflowY === 'auto' || style.overflowY === 'scroll') &&
                    (el as HTMLElement).scrollTop > 0) {
                    (el as HTMLElement).scrollTop = 0;
                }
            });
        });
        await this.page.waitForTimeout(200);
    }

    private async selectDateInCalendar(pickerInput: Locator, isoDate: string) {
        await this.scrollDialogToTop();
        await pickerInput.scrollIntoViewIfNeeded();
        await pickerInput.click({ force: true });
        await this.page.waitForTimeout(400);

        const dropdown = this.page.locator('.ant-picker-dropdown').filter({ visible: true }).first();
        await dropdown.waitFor({ state: 'visible', timeout: 5000 });
        const dateCell = dropdown.locator(`.ant-picker-cell[title="${isoDate}"]`).first();
        await dateCell.waitFor({ state: 'visible', timeout: 3000 });
        await dateCell.click();
        await this.page.waitForTimeout(300);
    }

    private async selectTimeInPicker(pickerInput: Locator, hours24: number, minutes: number) {
        await pickerInput.scrollIntoViewIfNeeded();
        await pickerInput.click({ force: true });
        await this.page.waitForTimeout(500);

        const h12 = hours24 % 12 || 12;
        const period = hours24 >= 12 ? 'PM' : 'AM';

        const hourContainer = this.page.locator(':text-is("Hour")').locator('..').filter({ visible: true }).first();
        if (await hourContainer.isVisible({ timeout: 3000 }).catch(() => false)) {
            await hourContainer.dblclick();
            await this.page.waitForTimeout(200);
            await this.page.keyboard.type(String(h12), { delay: 50 });
            await this.page.waitForTimeout(200);

            const minuteContainer = this.page.locator(':text-is("Minute")').locator('..').filter({ visible: true }).first();
            if (await minuteContainer.isVisible({ timeout: 1000 }).catch(() => false)) {
                await minuteContainer.dblclick();
                await this.page.waitForTimeout(200);
                await this.page.keyboard.type(String(minutes).padStart(2, '0'), { delay: 50 });
                await this.page.waitForTimeout(200);
            }

            const periodBtn = this.page.getByText(period, { exact: true }).filter({ visible: true }).first();
            if (await periodBtn.isVisible({ timeout: 1000 }).catch(() => false)) {
                await periodBtn.click();
                await this.page.waitForTimeout(200);
            }
        } else {
            await pickerInput.dblclick({ force: true });
            await this.page.waitForTimeout(200);
            await this.page.keyboard.type(
                `${String(h12).padStart(2, '0')}:${String(minutes).padStart(2, '0')} ${period}`,
                { delay: 50 }
            );
            await this.page.waitForTimeout(200);
        }

        const setTimeBtn = this.page.getByRole('button', { name: /set time/i }).first();
        await setTimeBtn.waitFor({ state: 'visible', timeout: 5000 });
        await setTimeBtn.click();
        await this.page.waitForTimeout(300);
    }

    async setVotingStartTime(offsetMinutes: number = 30) {
        const dt = new Date(Date.now() + offsetMinutes * 60 * 1000);
        const isoDate = dt.toISOString().split('T')[0];

        const dialog = this.page.locator('[role="dialog"]');
        const startDateInput = dialog.getByRole('textbox', { name: /start date/i });
        await this.selectDateInCalendar(startDateInput, isoDate);

        const startTimeInput = dialog.locator('input[placeholder*="AM"]').first();
        await this.selectTimeInPicker(startTimeInput, dt.getHours(), dt.getMinutes());
    }

    async setVotingEndTime(startOffsetMinutes: number = 30, durationMinutes: number = 5) {
        const endDt = new Date(Date.now() + (startOffsetMinutes + durationMinutes) * 60 * 1000);
        const isoDate = endDt.toISOString().split('T')[0];

        const dialog = this.page.locator('[role="dialog"]');

        const endDateInput = dialog.getByRole('textbox', { name: /end date/i });
        if (await endDateInput.isVisible({ timeout: 3000 }).catch(() => false)) {
            await this.selectDateInCalendar(endDateInput, isoDate);
        }

        const endTimeInput = dialog.locator('input[placeholder*="AM"]').nth(1);
        if (await endTimeInput.isVisible({ timeout: 3000 }).catch(() => false)) {
            await this.selectTimeInPicker(endTimeInput, endDt.getHours(), endDt.getMinutes());
        }
    }

    private optionNameInputs() {
        return this.page.locator('input[placeholder*="choice" i], input[placeholder*="one-word" i]');
    }

    async addOptions(options: Array<{ text: string; imagePath: string }>) {
        await this.optionNameInputs().first().waitFor({ state: 'attached', timeout: 10000 });

        for (let i = 0; i < options.length; i++) {
            const optionInput = this.page.locator(`#options_${i}_name`);
            if (await optionInput.count() === 0) {
                await this.addOptionButton.waitFor({ state: 'visible', timeout: 5000 });
                await this.addOptionButton.click();
                await this.page.waitForTimeout(500);
                await optionInput.waitFor({ state: 'attached', timeout: 5000 });
            }

            await optionInput.fill(options[i].text, { force: true });
            await this.page.waitForTimeout(150);

            const fileInput = this.page.locator('[role="dialog"] input[type="file"]').nth(i);
            if (await fileInput.count() > 0) {
                await fileInput.setInputFiles(options[i].imagePath);
                await this.page.waitForTimeout(150);
            }
        }
    }

    async publish() {
        const dialogHeading = this.page.locator('[role="dialog"] h1').first();
        if (await dialogHeading.count() > 0) {
            await dialogHeading.click({ force: true });
            await this.page.waitForTimeout(500);
        }
        await this.page.locator('.ant-picker-dropdown').first().waitFor({ state: 'hidden', timeout: 3000 }).catch(() => { });
        await this.publishButton.waitFor({ state: 'visible', timeout: 10000 });
        await this.publishButton.click({ force: true });
    }

    async waitForFailModal(): Promise<string> {
        await this.failModal.waitFor({ state: 'visible', timeout: 10000 });
        const message = await this.failModalMessage.textContent() || '';
        return message.trim();
    }

    async closeFailModal() {
        await this.failModalCloseButton.click();
        await this.failModal.waitFor({ state: 'hidden', timeout: 5000 }).catch(() => { });
    }

    async verifyScheduledIndicator(_proposalTitle: string) {
        await this.page.waitForURL(/club-proposals/, { timeout: 15000 }).catch(() => { });
        await this.page.waitForLoadState('networkidle');

        const scheduledBadge = this.page.locator('span, div, .ant-tag, .ant-badge')
            .filter({ hasText: /scheduled/i })
            .filter({ visible: true })
            .first();

        await expect(scheduledBadge, 'Proposal should show a Scheduled indicator').toBeVisible({ timeout: 15000 });
    }

    async verifyCeleryTaskScheduled() {
        const scheduledBadge = this.page.locator('span, div, .ant-tag, .ant-badge, .badge')
            .filter({ hasText: /scheduled/i })
            .filter({ visible: true })
            .first();

        await expect(scheduledBadge, 'Celery task should be reflected as Scheduled status on the proposal').toBeVisible({ timeout: 15000 });
    }
}

export class ManageCreditsCard {
    readonly page: Page;

    constructor(page: Page) {
        this.page = page;
    }

    private get card() {
        return this.page.locator('.member-credits-card');
    }

    /**
     * Search for a member by email in the credits multi-select, then click the exact matching option.
     * Using email ensures a unique match when multiple members share the same display name.
     */
    async searchAndSelectMember(email: string) {
        const card = this.card;
        await card.waitFor({ state: 'visible', timeout: 15000 });

        // Click the search input to open the dropdown
        const searchSelector = card.locator('.ant-select-selector');
        await searchSelector.waitFor({ state: 'visible', timeout: 10000 });
        await searchSelector.click();
        await this.page.waitForTimeout(300);

        // Type the full email to narrow the results to a single member
        await this.page.keyboard.type(email, { delay: 60 });
        await this.page.waitForTimeout(800);

        // Select the option whose text contains this exact email
        const emailRegex = new RegExp(email.replace(/[+.]/g, '\\$&'), 'i');
        const option = this.page.locator('.ant-select-dropdown')
            .filter({ visible: true })
            .locator('.ant-select-item-option')
            .filter({ hasText: emailRegex })
            .first();

        // Retry up to 3 times — dropdown results can load slowly on the second search
        let selected = false;
        for (let attempt = 0; attempt < 3; attempt++) {
            const isVisible = await option.isVisible({ timeout: 5000 }).catch(() => false);
            if (isVisible) {
                await option.click();
                selected = true;
                break;
            }
            await this.page.waitForTimeout(1000);
        }

        // Final fallback: press Enter if option still not clickable
        if (!selected) {
            await this.page.keyboard.press('Enter');
            await this.page.waitForTimeout(600);
        }

        // Verify a member tag was actually added to the selector
        const memberTag = this.card.locator('.ant-select-selection-item');
        await memberTag.waitFor({ state: 'visible', timeout: 10000 });
        await this.page.waitForTimeout(400);
    }

    /**
     * Click either "Add Participation Credits" or "Remove Participation Credits".
     */
    async clickCreditAction(actionLabel: string) {
        const card = this.card;
        const btn = card.locator('div.add-remove')
            .filter({ hasText: new RegExp(actionLabel, 'i') })
            .first();
        await btn.waitFor({ state: 'visible', timeout: 10000 });
        await btn.click();
        await this.page.waitForTimeout(300);
    }

    /**
     * Set the numeric credit amount using the ant-input-number inside the card.
     */
    async enterCreditAmount(amount: string) {
        const card = this.card;
        const input = card.locator('input.ant-input-number-input');
        await input.waitFor({ state: 'visible', timeout: 10000 });
        await input.click({ clickCount: 3 });
        await input.fill(amount);
    }

    /**
     * Fill the reason textarea.
     */
    async enterReason(reason: string) {
        const card = this.card;
        const textarea = card.locator('textarea.reason, textarea[placeholder*="explanation"]');
        await textarea.waitFor({ state: 'visible', timeout: 10000 });
        await textarea.fill(reason);
    }

    /**
     * Click the Submit button, then confirm the "You'll be adding/removing X credits" modal.
     */
    async clickSubmit() {
        const card = this.card;
        const submitBtn = card.locator('button.submit-button');
        await submitBtn.waitFor({ state: 'visible', timeout: 10000 });
        await submitBtn.click();

        // A confirmation modal appears — click the CONFIRM (ok-button) to finalise
        const confirmModal = this.page.locator('.ant-confirm-credits-modal');
        await confirmModal.waitFor({ state: 'visible', timeout: 10000 });
        const confirmBtn = confirmModal.locator('button.ok-button');
        await confirmBtn.waitFor({ state: 'visible', timeout: 10000 });
        await confirmBtn.click();

        // Wait for modal to close, then for page to finish reloading after the credit update
        await confirmModal.waitFor({ state: 'hidden', timeout: 15000 }).catch(() => {});
        await this.page.waitForLoadState('domcontentloaded', { timeout: 15000 }).catch(() => {});
        await this.page.locator('.ant-spin-spinning').waitFor({ state: 'hidden', timeout: 20000 }).catch(() => {});
        await this.page.waitForTimeout(1000);
    }
}
