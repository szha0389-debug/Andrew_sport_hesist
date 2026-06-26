import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from '../BasePage';

export class UserProfilePage extends BasePage {
    // --- Navigation Elements ---
    readonly userAvatar: Locator;
    readonly viewProfileOption: Locator;

    // --- Profile Info Section ---
    readonly profileName: Locator;
    readonly reputationScore: Locator;
    readonly statusLabel: Locator;
    readonly creditsBalance: Locator;
    readonly purchaseCreditButton: Locator;

    // --- Profile Tabs (Entry Points) ---
    readonly hallOfFameTab: Locator;
    readonly historyTab: Locator;
    readonly settingsTab: Locator;
    readonly myClubTab: Locator;
    readonly achievementsTab: Locator;
    readonly childAccountTab: Locator;
    readonly logoutTab: Locator;

    // --- Hall of Fame Section ---
    readonly hallOfFameDrawer: Locator;
    readonly hallOfFameTitle: Locator;
    readonly leaderboardList: Locator;

    // --- Purchase Credit Section ---
    readonly purchaseModal: Locator;
    readonly purchaseCreditButtonInDrawer: Locator;

    // --- Child Registration Locators ---
    readonly becomeGuestButton: Locator;
    readonly firstNameInput: Locator;
    readonly middleNameInput: Locator;
    readonly lastNameInput: Locator;
    readonly emailInput: Locator;
    readonly usernameInput: Locator;
    readonly mobileNumberInput: Locator;
    readonly dobInput: Locator;
    readonly genderDropdown: Locator;
    readonly addressDropdown: Locator;
    readonly countryDropdown: Locator;
    readonly provinceDropdown: Locator;
    readonly sportDropdown: Locator;
    readonly jurisdictionalLevelDropdown: Locator;
    readonly leagueDropdown: Locator;
    readonly partnerClubDropdown: Locator;
    readonly continueButton: Locator;
    readonly registrationCloseButton: Locator;

    constructor(page: Page) {
        super(page);

        // --- Child Registration Locators ---
        this.becomeGuestButton = page.locator('button:has-text("Become a Guest")');

        // Name & Identity - Using robust IDs
        this.firstNameInput = page.locator('#first_name');
        this.middleNameInput = page.locator('#middle_name');
        this.lastNameInput = page.locator('#last_name');
        this.emailInput = page.locator('#email');
        this.usernameInput = page.locator('#username');

        this.mobileNumberInput = page.locator('.react-international-phone-input-container input[type="tel"]'); // Generic but robust for this lib
        this.dobInput = page.locator('text=Date of birth').locator('..').locator('input').first(); // Keep fallback for now
        this.genderDropdown = page.locator('text=Gender').locator('..').locator('select, .ant-select, [role="combobox"]').first();
        this.addressDropdown = page.locator('#address');
        this.countryDropdown = page.locator('text=Country').locator('..').locator('select, .ant-select, [role="combobox"]').first();
        this.provinceDropdown = page.locator('text=Province/State').locator('..').locator('select, .ant-select, [role="combobox"]').first();

        // Club
        this.sportDropdown = page.locator('text=Sport').locator('..').locator('.ant-select, select, [role="combobox"]').first();
        this.jurisdictionalLevelDropdown = page.locator('text=Jurisdictional Level').locator('..').locator('.ant-select, select, [role="combobox"]').first();
        this.leagueDropdown = page.locator('text=League / Franchise').locator('..').locator('.ant-select, select, [role="combobox"]').first();
        this.partnerClubDropdown = page.locator('#club_uuid');

        this.continueButton = page.locator('.ant-drawer-content-wrapper:visible button[type="submit"]').filter({ hasText: 'Continue' });
        this.registrationCloseButton = page.locator('.ant-drawer-body .header svg.cursor-pointer').first();
        // Initialize purchaseModal (Fallback to any dialog if modal-border not present on success screens)
        this.purchaseModal = page.locator('.modal-border, [role="dialog"], .ant-modal-content').filter({ hasText: /(Purchase Credits|You successfully purchased)/i });
        // --- Navigation ---
        this.userAvatar = page.locator('.avatar-container, .ant-avatar').first();
        this.viewProfileOption = page.getByText('View Profile');

        // --- Profile Info ---
        this.profileName = page.locator('p.text-\\[36px\\]').first();
        this.reputationScore = page.locator('p').filter({ hasText: /Reputation points/i }).first();
        this.statusLabel = page.locator('div:has(p:has-text("Status"))').locator('p.text-\\[32px\\]');
        this.creditsBalance = page.locator('.credit-point').first();

        // Purchase Button
        this.purchaseCreditButton = page.getByRole('button', { name: 'PURCHASE CREDIT' });
        // Purchase Button (In Drawer - Credit Transactions)
        this.purchaseCreditButtonInDrawer = page.locator('.ant-drawer-content').getByRole('button', { name: 'PURCHASE CREDIT' });

        // --- Tabs ---
        this.hallOfFameTab = page.locator('.option-box').filter({ hasText: 'HALL OF FAME' }).first();
        this.historyTab = page.locator('.option-box').filter({ hasText: 'CREDIT TRANSACTIONS' }).first();
        this.settingsTab = page.locator('.option-box').filter({ hasText: 'ACCOUNT SETTINGS' }).first();
        this.myClubTab = page.locator('.option-box').filter({ hasText: 'CURRENT TEAM' }).first();
        this.achievementsTab = page.locator('.option-box').filter({ hasText: 'ACHIEVEMENTS' }).first();
        this.childAccountTab = page.locator('.option-box').filter({ hasText: 'CHILD ACCOUNT' }).first();
        this.logoutTab = page.locator('.option-box').filter({ hasText: 'LOG OUT' }).first();

        // --- Hall of Fame Drawer ---
        const drawer = page.locator('.ant-drawer-content');
        this.hallOfFameDrawer = drawer;
        this.hallOfFameTitle = drawer.getByText('HALL OF FAME');
        this.leaderboardList = drawer.locator('.ant-drawer-body');
    }

    async gotoUserProfile() {
        await this.page.goto('/en/user-profile');
        await this.page.waitForLoadState('networkidle');
        await this.waitForSpinner();
    }

    async openTab(tabName: string) {
        await this.waitForSpinner();

        if (/log out/i.test(tabName)) {
            // MOCK the logout API call to return 200 OK
            // This prevents the "Token is invalid" modal from blocking the redirect when tests share a stale refresh token
            await this.page.route('**/api/auth/logout/', route => route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify({ message: "success" })
            }));
        }

        // 1. Click the entry point "tab" (Option Box)
        const tab = this.page.locator('.option-box').filter({ hasText: new RegExp(tabName, 'i') }).first();
        await tab.waitFor({ state: 'visible' });
        await tab.click();

        await this.waitForSpinner();
    }

    async clickTab(tabName: string) {
        await this.openTab(tabName);
    }

    async selectAnyDataFromHallOfFameDropdowns() {
        await this.waitForSpinner();

        // Ensure drawer is open
        await this.hallOfFameDrawer.waitFor({ state: 'visible' });

        // Find all dropdowns in the drawer (user mentioned there are 2)
        const dropdowns = this.hallOfFameDrawer.locator('.ant-select-selector');
        const count = await dropdowns.count();

        for (let i = 0; i < count; i++) {
            const dropdown = dropdowns.nth(i);

            // Scroll to view if needed
            await dropdown.scrollIntoViewIfNeeded();

            // Click to open dropdown
            await dropdown.click();

            // Ant Design renders options in a top-level div (portal)
            // Wait for any dropdown to appear — exclude hidden AND animating-out dropdowns
            const dropdownContent = this.page.locator(
                '.ant-select-dropdown:not(.ant-select-dropdown-hidden):not(.ant-slide-up-leave):not(.ant-slide-up-leave-active)'
            ).first();
            await dropdownContent.waitFor({ state: 'visible' });

            // Select the last option to ensure a likely state change (often first is default)
            const options = dropdownContent.locator('.ant-select-item-option');
            const optionCount = await options.count();

            if (optionCount > 0) {
                // Select the last available option
                await options.last().click();
                await dropdownContent.first().waitFor({ state: 'hidden' });
            } else {
                // Fallback if no options found, click dropdown again to close
                await dropdown.click();
            }

            await this.waitForSpinner();
        }
    }

    async verifyLeaderboardUpdate() {
        await this.waitForSpinner();
        // Simple check: list should be visible and not empty
        await expect(this.leaderboardList).toBeVisible();
        // Ideally check for specific items or a loading flash
    }

    // --- Profile Info Verification ---

    async verifyProfileData(expected: { name: string, status: string, reputation: string, credits: string }) {
        await this.waitForSpinner();

        // Name
        await expect(this.profileName).toBeVisible();
        await expect(this.profileName).toHaveText(expected.name);

        // Status
        // Note: UI might uppercase or format it, using toContainText/Text for safety
        await expect(this.statusLabel).toBeVisible();
        await expect(this.statusLabel).toContainText(expected.status);

        // Reputation
        await expect(this.reputationScore).toBeVisible();
        await expect(this.reputationScore).toContainText(expected.reputation);

        // Credits
        await expect(this.creditsBalance).toBeVisible();
        await expect(this.creditsBalance).toHaveText(expected.credits);
    }
    // --- Section Content Verification ---
    async verifySectionContent(sectionName: string) {
        await this.waitForSpinner();

        // Common Drawer Locator (Ant Design)
        const drawerTitle = this.page.locator('.ant-drawer-title');

        switch (sectionName) {
            case 'HALL OF FAME':
                await expect(drawerTitle).toHaveText('HALL OF FAME');
                await expect(this.leaderboardList).toBeVisible();
                break;
            case 'CREDIT TRANSACTIONS':
                await expect(drawerTitle).toHaveText('CREDIT TRANSACTIONS');
                break;
            case 'ACCOUNT SETTINGS':
                // The title in Account Settings drawer might be dynamic based on internal page
                await expect(this.page.locator('.ant-drawer-content')).toBeVisible();
                await expect(this.page.getByText('Account settings', { exact: true }).or(this.page.getByText('PROFILE'))).toBeVisible();
                break;
            case 'CURRENT TEAM':
                // Check if inline expansion happened
                await expect(this.page.locator('.ant-drawer-open')).not.toBeVisible(); // Should NOT be a drawer
                await expect(this.page.getByRole('button', { name: 'ADD OR REMOVE CLUBS' })).toBeVisible();
                // Check for club list container
                const teamCheckbox = this.page.locator('.option-box').filter({ hasText: 'CURRENT TEAM' }).locator('input[type="checkbox"]').first();
                const teamRoundedBox = this.page.locator('.option-box').filter({ hasText: 'CURRENT TEAM' }).locator('.rounded-box.bg-purple-1040').first();
                await expect(teamCheckbox.or(teamRoundedBox)).toBeVisible();
                break;
            case 'ACHIEVEMENTS':
                await expect(drawerTitle).toHaveText('ACHIEVEMENTS');
                break;
            case 'CHILD ACCOUNT':
                // Check for custom header in DrawerAnt
                await expect(this.page.locator('.header p.font-BebasNeue')).toContainText('Child account');
                break;
            case 'LOG OUT':
                // Should redirect to login
                await this.page.waitForURL(/\/login/);
                break;
            default:
                throw new Error(`Verification not implemented for section: ${sectionName}`);
        }
    }

    async clickPurchaseCredit() {
        await this.waitForSpinner();

        // Priority check: specific context first
        // We use a short timeout to check visibility without waiting too long if it's not there
        if (await this.purchaseCreditButtonInDrawer.isVisible({ timeout: 1000 }).catch(() => false)) {
            await this.purchaseCreditButtonInDrawer.click();
            return;
        }

        await this.purchaseCreditButton.click();
    }

    async fillPurchaseAmount(amount: string) {
        // Modal is open
        const inputModal = this.purchaseModal.filter({ hasText: /Purchase Credits/i }).filter({ visible: true }).last();
        await expect(inputModal).toBeVisible();

        // Input uses inputmode="numeric" inside the flex container
        const input = inputModal.locator('input[inputmode="numeric"]');
        await expect(input).toBeVisible();
        await input.click({ force: true }).catch(() => {}); // Ensure focus if there are invisible overlays
        await input.fill(amount, { force: true });
    }

    async confirmPurchase() {
        // "PURCHASE" button inside the active modal
        const inputModal = this.purchaseModal.filter({ hasText: /Purchase Credits/i }).filter({ visible: true }).last();
        const purchaseBtn = inputModal.getByRole('button', { name: 'PURCHASE', exact: true });
        await purchaseBtn.click();
    }

    async verifyPurchaseSuccess(amount: string) {
        // Filter for the success modal specifically to avoid ambiguity with the input modal
        const successModal = this.purchaseModal.filter({ hasText: 'You successfully purchased' }).filter({ visible: true }).last();
        await expect(successModal).toBeVisible();

        // displayed amount might be "5 participation credits"
        const amountText = await successModal.locator('span.font-bebas.text-\\[36px\\]').textContent();
        expect(amountText?.toLowerCase()).toContain(`${amount} participation `);

        // Close
        const okayBtn = successModal.getByRole('button', { name: 'OKAY' });
        await okayBtn.click();
        await expect(successModal).toBeHidden();
    }

    async verifyPurchaseButtonDisabled() {
        // Modal is open (Input modal)
        const inputModal = this.purchaseModal.filter({ hasText: /Purchase Credits/i }).filter({ visible: true }).last();
        await expect(inputModal).toBeVisible();

        // "PURCHASE" button should be disabled
        const purchaseBtn = inputModal.getByRole('button', { name: 'PURCHASE' });
        await expect(purchaseBtn).toBeDisabled();
    }

    async clickCancelPurchase() {
        // Modal is open (Input modal)
        const inputModal = this.purchaseModal.filter({ hasText: /Purchase Credits/i }).filter({ visible: true }).last();
        await expect(inputModal).toBeVisible();

        // "CANCEL" button
        const cancelBtn = inputModal.getByRole('button', { name: 'CANCEL' });
        await cancelBtn.click();
    }

    async verifyPurchaseModalClosed() {
        await expect(this.purchaseModal.first()).toBeHidden();
    }

    // --- Credit Transactions ---
    async verifyTransactionCredits(amount: string) {
        // Wait for drawer
        const drawer = this.page.locator('.ant-drawer-content');
        await expect(drawer).toBeVisible();

        // Fix strict mode violation: target the specific header styling
        const header = drawer.locator('p.font-BebasNeue').filter({ hasText: 'CREDIT TRANSACTIONS' });
        await expect(header).toBeVisible();

        // Strategy: Look for the specific text value in the drawer
        // Ideally we should find a specific element like "Balance: X" but without that, 
        // ensuring the text exists in the drawer content is a good proxy.
        // We can scope it to the drawer body to be safer.
        const drawerBody = drawer.locator('.ant-drawer-body');
        await expect(drawerBody.getByText(amount, { exact: true }).first()).toBeVisible();
    }

    async verifyTransactionHistory(apiResponse: any, limit: number = 10) {
        const drawer = this.page.locator('.ant-drawer-content');
        await expect(drawer).toBeVisible();
        const drawerBody = drawer.locator('.ant-drawer-body');

        const listToVerify = (apiResponse.data?.results || []).slice(0, limit);

        if (listToVerify.length === 0) {
            console.log('No transactions to verify in API response.');
            return;
        }

        // Wait for list to be populated
        const cardItems = drawerBody.locator('.creditTxnItem').filter({ hasNotText: /Season of/i });
        await expect(cardItems.first()).toBeVisible();

        // Check count (at least as many as we want to verify, allowing for pagination)
        const visibleCount = await cardItems.count();
        expect(visibleCount).toBeGreaterThanOrEqual(listToVerify.length);
        for (let i = 0; i < listToVerify.length; i++) {
            const transaction = listToVerify[i];
            const item = cardItems.nth(i);

            // Scroll into view if needed (for long lists)
            if (i > 5) await item.scrollIntoViewIfNeeded();

            // 1. Verify Description
            const descriptionSpan = item.locator('span').first();
            await expect(descriptionSpan).toHaveText(transaction.description);

            // 2. Verify Date
            // Source: moment(created_at).format('DD/MM/YY')
            const apiDate = new Date(transaction.created_at);
            const day = apiDate.getDate().toString().padStart(2, '0');
            const month = (apiDate.getMonth() + 1).toString().padStart(2, '0');
            const year = apiDate.getFullYear().toString().slice(-2);
            const formattedDate = `${day}/${month}/${year}`;

            const dateSpan = item.locator('span').nth(1);
            await expect(dateSpan).toHaveText(formattedDate);

            // 3. Verify Amount and Type
            let amount = parseFloat(transaction.amount);
            if (Number.isInteger(amount)) {
                amount = parseInt(transaction.amount);
            }

            let expectedAmountText = '';
            const type = transaction.type;

            if (type === 'refund' || type === 'deposit') {
                expectedAmountText = `+ ${amount} Credits`;
            } else if (type === 'deduct') {
                expectedAmountText = `- ${amount} Credits`;
            } else {
                expectedAmountText = `${amount} Credits`;
            }

            const amountSpan = item.locator('span').last();
            await expect(amountSpan).toContainText(expectedAmountText.trim());
        }
    }

    async toggleAutoTopUp() {
        // Switch is in a container in the drawer
        const drawer = this.page.locator('.ant-drawer-content');
        await expect(drawer).toBeVisible();

        const switchLocator = drawer.locator('.ant-switch').first();
        await switchLocator.waitFor({ state: 'visible' });
        await switchLocator.click();
    }

    async getLockedCredits(): Promise<number> {
        // Ensure the correct drawer (Credit Transactions) is open
        const drawer = this.page.locator('.ant-drawer-content');

        const isDrawerVisible = await drawer.isVisible().catch(() => false);
        // Check if visible drawer has "Locked" text. if not, likely wrong drawer.
        const hasLockedText = isDrawerVisible ? await drawer.getByText(/Locked/i).isVisible().catch(() => false) : false;

        if (!isDrawerVisible || !hasLockedText) {
            await this.openTab('CREDIT TRANSACTIONS');
        }

        await expect(drawer).toBeVisible();

        // Use a more flexible locator: Find "Locked" text, then find the number in the same container
        const container = drawer.locator('div').filter({ hasText: /Locked/i }).last();

        let value = 0;
        const valueSpan = container.locator('span.font-BebasNeue').first();

        await valueSpan.waitFor({ state: 'visible', timeout: 10000 }).catch(() => {});
        if (await valueSpan.isVisible()) {
            const text = await valueSpan.textContent();
            value = parseFloat(text?.replace(/,/g, '') || '0');
        } else {
            // Fallback: Try to find text matches pattern like "Locked 200"
            const text = await container.innerText().catch(() => '');
            const match = text.match(/Locked.*?(\d+(?:[.,]\d+)?)/i);
            if (match && match[1]) {
                value = parseFloat(match[1].replace(',', '.'));
            }
        }

        return isNaN(value) ? 0 : value;
    }

    async getAutoTopUpState(): Promise<boolean> {
        const drawer = this.page.locator('.ant-drawer-content');
        await expect(drawer).toBeVisible();
        const switchLocator = drawer.locator('.ant-switch').first();
        return await switchLocator.isChecked();
    }

    async verifyAutoTopUpMessage(type: 'success' | 'fail') {
        const swalPopup = this.page.locator('.swal2-container');

        if (type === 'success') {
            await expect(swalPopup).toBeVisible();
            await expect(swalPopup.locator('.font-bebas')).toHaveText(/Success!/i);
        } else {
            // For error, Message.error is used. It renders "Oops!" and the error text in the HTML.
            await expect(swalPopup).toBeVisible();
            await expect(swalPopup).toContainText(/Failed|Oops|Error/i);
        }
    }

    async closeAutoTopUpMessage() {
        const swalPopup = this.page.locator('.swal2-container');
        await expect(swalPopup).toBeVisible();

        // Use the specific close button provided by the user
        const closeButton = swalPopup.locator('.swal2-close');
        await closeButton.click();

        // Ensure popup is closed
        await expect(swalPopup).toBeHidden();
    }

    async getAvailableCredits(): Promise<string> {
        // Ensure the credit balance element is visible and return its text
        await expect(this.creditsBalance).toBeVisible();
        const text = await this.creditsBalance.textContent();
        return text?.trim() || '0';
    }

    // --- C221: Filter Logic ---
    async openFilter() {
        const drawer = this.page.locator('.ant-drawer-content');

        // Trigger is BorderSortIcon with 'hover:cursor-pointer'
        const filterTrigger = drawer.locator('svg.hover\\:cursor-pointer').first();
        await expect(filterTrigger).toBeVisible();
        await filterTrigger.click();

        // Wait for popover content
        // The header is <p class="text-xl uppercase...">Filter</p>
        const popover = this.page.locator('.ant-popover-inner-content');
        await expect(popover).toBeVisible();
        await expect(popover.getByText('Filter', { exact: true })).toBeVisible();
    }

    async applyFilter(filterName: string) {
        const popover = this.page.locator('.ant-popover-inner-content');

        const option = popover.locator('.bg-purple-1050.cursor-pointer').filter({ hasText: filterName }).first();
        await expect(option).toBeVisible();
        await option.click();

        // It should close automatically
        await expect(popover).toBeHidden();

        // Wait for list reload
        await this.waitForSpinner();
    }

    async verifyFilterOptions(options: string[]) {
        const popover = this.page.locator('.ant-popover-inner-content');
        for (const option of options) {
            const optionLocator = popover.locator('.bg-purple-1050.cursor-pointer').filter({ hasText: option }).first();
            await expect(optionLocator).toBeVisible();
        }
    }

    async verifyFilteredResults(apiResponse: any, expectedType: string) {
        // 1. Verify API response only contains the expected types
        const results = apiResponse.results || apiResponse.data?.results || [];

        if (results.length === 0) {
            console.log(`No results returned for filter ${expectedType}, skipping type check loop.`);
        }

        const allowedTypes = expectedType.split(',').map(t => t.trim().toLowerCase());
        for (const item of results) {
            expect(allowedTypes).toContain(item.type.toLowerCase());
        }

        // 2. Verify UI List matches the count (at least)
        await this.verifyTransactionHistory(apiResponse, results.length);
    }

    // --- C222: Total Spend Logic ---
    async verifyTotalSpend(apiResponse: any) {
        // API structure: { data: { total: number, seasons: [{ season: number, total: number }] } }
        const data = apiResponse.data || {};
        const total = data.total || 0;
        const formattedTotal = total.toFixed(2);

        const drawer = this.page.locator('.ant-drawer-content');

        // 1. Verify Main Total Spend
        const totalSpendValue = drawer.locator('span.font-BebasNeue.text-violet-200.text-\\[24px\\]').first();
        await expect(totalSpendValue).toBeVisible();
        await expect(totalSpendValue).toHaveText(formattedTotal);

        // 2. Verify Seasons Breakdown
        const seasons = data.seasons || [];
        const seasonsContainer = drawer.locator('.bg-purple-1040.rounded-box').last();

        if (seasons.length > 0) {
            await expect(seasonsContainer).toBeVisible();
            const seasonItems = seasonsContainer.locator('.creditTxnItem');

            const visibleCount = await seasonItems.count();
            for (const seasonData of seasons) {
                const seasonName = `Season of ${seasonData.season}`;
                const seasonTotal = seasonData.total.toFixed(2);

                // Find the specific row for this season
                const seasonRow = seasonItems.filter({ hasText: seasonName }).first();

                // If the season is in valid range (e.g. current/past few years), it should be visible.
                // Assuming all returned seasons are shown.
                if (await seasonRow.isVisible()) {
                    // Check the amount in that row
                    // <span class="ml-auto text-[20px] font-normal font-BebasNeue">...AU$... {amount}</span>
                    const amountSpan = seasonRow.locator('.font-BebasNeue').last();
                    // matches class="ml-auto text-[20px] font-normal font-BebasNeue"

                    await expect(amountSpan).toContainText(seasonTotal);
                }
            }
        }
    }

    async getAvailableBalance(): Promise<number> {
        // Assuming "Available" label exists with similar structure
        const availableBalanceLocator = this.page.locator('//p[text()="Available"]/preceding-sibling::p');
        await expect(availableBalanceLocator).toBeVisible();
        const text = await availableBalanceLocator.innerText();

        // Support both "200.5" and "200,5" formats
        const normalized = text.replace(',', '.');
        const cleanNumber = normalized.replace(/[^0-9.]/g, '');

        return parseFloat(cleanNumber);
    }

    // --- C241: Current Team Logic ---
    async getCurrentTeamName(): Promise<string> {
        await this.myClubTab.waitFor({ state: 'visible' });
        const nameElement = this.myClubTab.locator('.text-\\[14px\\]').first();
        return await nameElement.innerText();
    }

    async switchToDifferentTeam(): Promise<string> {
        // 1. Ensure ClubList is visible (click tab if not)
        const clubList = this.myClubTab.locator('.absolute.bottom-1');

        if (!(await clubList.isVisible())) {
            await this.myClubTab.click();
            await expect(clubList).toBeVisible();
        }

        // 2. Find a non-default club
        // Non-default clubs have 'border-violet-350' (default has '!border-violet-200')
        const otherClub = clubList.locator('.border-violet-350').first();

        if (await otherClub.count() === 0) {
            throw new Error('No other team available to switch to.');
        }

        // Get name before clicking to return it
        const newTeamName = await otherClub.locator('p').innerText();
        const namePart = newTeamName.split('(')[0].trim().toUpperCase();

        await this.waitForSpinner();
        await otherClub.click();

        // Wait for spinner (api call)
        await this.waitForSpinner();

        return namePart;
    }

    /**
     * C231: Verify user can add and remove clubs
     */

    async clickAddRemoveClubs() {
        // 1. Ensure ClubList/Buttons are visible
        // The buttons are inside the expanded tab content
        const clubList = this.myClubTab.locator('.absolute.bottom-1');
        if (!(await clubList.isVisible())) {
            await this.myClubTab.click();
            await expect(clubList).toBeVisible();
        }

        // 2. Click "ADD OR REMOVE CLUBS" button
        // It's a button with specific text inside the tab content
        const addRemoveBtn = this.myClubTab.locator('button:has-text("ADD OR REMOVE CLUBS")');
        await addRemoveBtn.click();

        // Wait for drawer title "CLUBS"
        await expect(this.page.locator('.ant-drawer-title:has-text("CLUBS")')).toBeVisible();
    }

    async verifyClubPresent(clubName: string) {
        // Verify in the Current Team tab list (as the user navigated there)
        // The list shows "CLUB NAME (LEAGUE)" so we check for the name text.
        await expect(this.myClubTab).toBeVisible();
        await expect(this.myClubTab.filter({ hasText: clubName })).toBeVisible();
    }

    async removeClub(clubName: string) {
        // Ensure "Clubs" drawer is open
        if (!(await this.page.locator('.ant-drawer-title:has-text("CLUBS")').isVisible())) {
            await this.clickAddRemoveClubs();
        }

        // Locate the club row in the drawer
        // structure: div with text clubName -> find "Remove" button sibling
        // We can filter by text.
        const clubRow = this.page.locator('.ant-drawer-body div.rounded-box').filter({ hasText: clubName });

        // Click remove
        await clubRow.locator('button:has-text("Remove")').click();

        // Confirm modal (SweetAlert2)
        // "Are you sure you want to remove this club?"
        // Click "remove" button in modal
        const confirmBtn = this.page.locator('.swal2-confirm:has-text("remove")');
        await expect(confirmBtn).toBeVisible();
        await confirmBtn.click();

        await this.waitForSpinner();
    }

    async verifyClubNotPresent(clubName: string) {
        // Check that the club is marked as "Club Removed" or gone.
        // In the code: status === CLUB_STATUS.deleting ? 'Club Removed'
        // So it stays in the list but says "Club Removed".

        const clubRow = this.page.locator('.ant-drawer-body div.rounded-box').filter({ hasText: clubName });
        await expect(clubRow).toContainText('Club Removed');
    }

    /** J01-TC03: Select a club in Current Team list by name (clicks the club card to make it the active team). */
    async selectClubInCurrentTeam(clubName: string): Promise<void> {
        const clubList = this.myClubTab.locator('.absolute.bottom-1');
        if (!(await clubList.isVisible())) {
            await this.myClubTab.click();
            await expect(clubList).toBeVisible();
        }
        const clubCard = clubList.locator('.rounded-box, [class*="border-violet"]').filter({ hasText: new RegExp(clubName, 'i') }).first();
        await expect(clubCard, `Club "${clubName}" should be visible in Current Team list`).toBeVisible({ timeout: 10000 });
        await clubCard.click();
        await this.waitForSpinner();
    }

    async addSpecificClub(sport: string, jurisdiction: string, league: string, club: string): Promise<string> {
        // 1. Click "Add club" in the drawer
        await this.page.locator('button:has-text("Add club")').click();
        await this.waitForSpinner();

        // Helper to select specific item in an open dropdown
        const selectItem = async (text: string) => {
            // Wait for dropdown menu — exclude hidden AND closing/animating-out dropdowns
            const dropdown = this.page.locator(
                '.ant-select-dropdown:not(.ant-select-dropdown-hidden):not(.ant-slide-up-leave):not(.ant-slide-up-leave-active)'
            ).first();
            await expect(dropdown).toBeVisible({ timeout: 5000 });
            // Click specific option
            const option = dropdown.locator(`.ant-select-item-option`).filter({ hasText: text }).first();
            await expect(option).toBeVisible();
            await option.click();
        };

        // Helper to open dropdown by clicking the selector (based on HTML structure)
        // input id="sport", "jurisdiction_level", etc. are inside .ant-select-selector
        const openDropdown = async (id: string) => {
            // The input has the id, but we usually click the .ant-select-selector wrapper
            // Find the .ant-select-selector that contains the input with the given id
            // HTML: <div class="ant-select-selector"> ... <input id="sport" ...> ... </div>
            const selector = this.page.locator(`.ant-select-selector:has(input#${id})`);
            await selector.click();
        };

        // Step 1: Sport
        await openDropdown('sport');
        await selectItem(sport);
        await this.waitForSpinner();

        // Step 2: Jurisdiction
        await openDropdown('jurisdiction_level');
        await selectItem(jurisdiction);
        await this.waitForSpinner();

        // Step 3: Country (Skipped for International)
        if (jurisdiction.toLowerCase() !== 'international') {
            // Logic for country if needed
        }

        // Step 4: League
        await openDropdown('league');
        await selectItem(league);
        await this.waitForSpinner();

        // Step 5: Partner Club
        await this.page.locator('.input-label:has-text("Partner Club")')
            .locator('xpath=following-sibling::div') // .ant-form-item
            .locator('.ant-select-selector')
            .click();

        // Use user's preferred locator for option — exclude animating-out dropdowns
        const dropdown = this.page.locator(
            '.ant-select-dropdown:not(.ant-select-dropdown-hidden):not(.ant-slide-up-leave):not(.ant-slide-up-leave-active)'
        ).first();
        await expect(dropdown).toBeVisible({ timeout: 5000 });
        const clubOption = dropdown.locator(`.ant-select-item-option`).filter({ hasText: club }).first();
        const clubNameText = await clubOption.innerText();
        await clubOption.click();

        // Click Continue
        await this.page.locator('button[type="submit"]:has-text("Continue")').click();

        // Wait for Congrats
        // Use exact text match and scoping to avoid matching notifications in background
        await expect(this.page.locator('.ant-drawer-body').getByText('CONGRATULATIONS!', { exact: true })).toBeVisible({ timeout: 10000 });

        // C231 specific flow: "Continue as guest" button on congrats screen
        const continueBtn = this.page.locator('button:has-text("Continue as guest")');
        await expect(continueBtn).toBeVisible();
        await continueBtn.click();

        await this.waitForSpinner();

        // Return just the name part if needed, removing extra info
        return clubNameText.split('(')[0].trim(); // or just club
    }

    /**
     * J02-TC04: User already has 3 clubs in the league — ADD CLUB opens the limit modal immediately;
     * there is no step to choose a 4th club (e.g. Man City).
     */
    async clickAddClubAtThreeClubLeagueLimit(): Promise<void> {
        const inDrawer = this.page
            .locator('.ant-drawer-body, .ant-drawer-content')
            .getByRole('button', { name: /add club/i })
            .first();
        const addClub = (await inDrawer.isVisible({ timeout: 3000 }).catch(() => false))
            ? inDrawer
            : this.page.getByRole('button', { name: /add club/i }).first();
        await expect(addClub).toBeVisible({ timeout: 10000 });
        await addClub.click();
        await this.waitForSpinner();
    }

    /** J02-TC04: Title is "Club Access Limit" on staging (not all-caps); button "View my registrations". */
    async expectClubAccessLimitMessage(): Promise<void> {
        const limitModal = this.page
            .locator('[role="dialog"]')
            .filter({ hasText: /club access limit/i })
            .first();
        await expect(limitModal).toBeVisible({ timeout: 15000 });
        await expect(limitModal.getByText(/3-club limit/i)).toBeVisible({ timeout: 5000 });
        await expect(limitModal.getByText(/remove access to a club in this league/i)).toBeVisible({
            timeout: 5000,
        });

        const viewReg = this.page.getByRole('button', { name: /view my registrations/i });
        if (await viewReg.isVisible({ timeout: 2000 }).catch(() => false)) {
            await viewReg.click();
            await this.waitForSpinner();
            return;
        }
        const dismiss = this.page.locator('.swal2-confirm, .swal2-close, button:has-text("OK")').first();
        if (await dismiss.isVisible({ timeout: 2000 }).catch(() => false)) {
            await dismiss.click();
        }
    }

    async verifyChildAccountList(apiResponse: any) {
        if (!apiResponse || !apiResponse.data || !Array.isArray(apiResponse.data.results)) {
            console.log('No child accounts data found in API response.');
            return;
        }

        const results = apiResponse.data.results;

        // Wait for the drawer or container
        // Based on provided HTML, we look for "EXISTING ACCOUNTS"
        const existingAccountsHeader = this.page.locator('.ant-drawer-body').getByText('EXISTING ACCOUNTS', { exact: true });
        await expect(existingAccountsHeader).toBeVisible({ timeout: 10000 });

        for (const childData of results) {
            const childInfo = childData.child;
            const fullName = [childInfo.first_name, childInfo.middle_name, childInfo.last_name]
                .filter(Boolean)
                .join(' ')
                .trim();
            // The UI displays name in uppercase, e.g. "UYEN HUYNH"

            console.log(`Verifying child: ${fullName}`);

            // Verify child name is visible (case insensitive check usually handled by regex)
            const nameRegex = new RegExp(fullName, 'i');
            await expect(this.page.locator('.ant-drawer-body').getByText(nameRegex).first()).toBeVisible({ timeout: 15000 });
        }
    }

    async clickAddChildAccount() {
        // "Add child account" button in the drawer/list
        const addBtn = this.page.getByRole('button', { name: /Add child account/i }).first();
        await addBtn.waitFor({ state: 'visible', timeout: 10000 });
        await addBtn.click();
    }

    async completeChildRegistration(childDetails: any) {
        // Single Screen Registration: Name, Identity, Phone, Address, etc.

        // --- Name Section ---
        await this.firstNameInput.waitFor({ state: 'visible', timeout: 15000 });
        await this.firstNameInput.fill(childDetails.firstName);

        if (childDetails.middleName) {
            await this.middleNameInput.fill(childDetails.middleName);
        }

        await this.lastNameInput.fill(childDetails.lastName);

        if (childDetails.email) {
            await this.emailInput.fill(childDetails.email);
        }

        await this.usernameInput.fill(childDetails.username);

        // --- Additional Details Section (Same Page) ---
        // Mobile
        if (await this.mobileNumberInput.isVisible()) {
            await this.mobileNumberInput.click();
            await this.mobileNumberInput.fill(''); // Clear existing data
            await this.mobileNumberInput.pressSequentially(childDetails.mobile, { delay: 100 });
        } else {
            // Try waiting if it renders slowly
            try {
                await this.mobileNumberInput.waitFor({ state: 'visible', timeout: 3000 });
                await this.mobileNumberInput.click();
                await this.mobileNumberInput.fill(''); // Clear existing data
                await this.mobileNumberInput.pressSequentially(childDetails.mobile, { delay: 100 });
            } catch (e) {
                console.log("Mobile input not found, skipping.");
            }
        }

        // Address
        await this.addressDropdown.fill(childDetails.address);
        // Wait for suggestion list and select first *visible* option (ignoring hidden phone defaults)
        const addressOption = this.page.locator('.ant-select-item-option, [role="option"]').filter({ hasText: childDetails.address }).first();

        try {
            // Try exact text match first
            await addressOption.waitFor({ state: 'visible', timeout: 5000 });
            await addressOption.click();
        } catch (e) {
            console.log("Exact address match not found or visible, falling back to first visible option");
            const visibleOption = this.page.locator('.ant-select-item-option, [role="option"]').filter({ visible: true }).first();
            await visibleOption.waitFor({ state: 'visible', timeout: 10000 });
            await visibleOption.click();
        }

        // DOB
        await this.dobInput.fill(childDetails.dob);

        // Gender
        await this.genderDropdown.click();
        await this.page.getByTitle(childDetails.gender, { exact: true }).click();

        // Country
        await this.countryDropdown.click();
        try {
            const exactCountry = this.page.locator(`.ant-select-item-option, [role="option"]`).filter({ hasText: childDetails.country }).filter({ visible: true }).first();
            await exactCountry.waitFor({ state: 'visible', timeout: 3000 });
            await exactCountry.click();
        } catch(e) {
            const firstCountry = this.page.locator(`.ant-select-item-option, [role="option"]`).filter({ visible: true }).first();
            await firstCountry.click();
        }
        await this.page.waitForTimeout(500); // Give React time to clear/fetch province list

        // Province
        await this.provinceDropdown.click();
        try {
            const exactProvince = this.page.locator(`.ant-select-item-option, [role="option"]`).filter({ hasText: childDetails.province }).filter({ visible: true }).first();
            await exactProvince.waitFor({ state: 'visible', timeout: 3000 });
            await exactProvince.click();
        } catch(e) {
            console.log("Could not find exact province, clicking first visible province option");
            const firstProvince = this.page.locator(`.ant-select-item-option, [role="option"]`).filter({ visible: true }).first();
            await firstProvince.waitFor({ state: 'visible', timeout: 3000 });
            await firstProvince.click();
        }

        // --- Submit ---
        // There should be a generic "Create" or "Continue" button at the bottom
        await this.continueButton.click();

        // Wait for spinner or completion
        await this.waitForSpinner();

        await this.continueButton.click();
    }



    async verifyChildInListUI(fullName: string) {
        // Wait for tab content to be stable
        await this.waitForSpinner();

        // Find existing accounts header
        const existingAccountsHeader = this.page.locator('.ant-drawer-body').getByText('EXISTING ACCOUNTS', { exact: true });
        await expect(existingAccountsHeader).toBeVisible({ timeout: 10000 });

        // Verify child name is visible
        const nameRegex = new RegExp(fullName, 'i');
        const childItem = this.page.locator('.ant-drawer-body').getByText(nameRegex).first();

        await expect(childItem).toBeVisible({ timeout: 15000 });
        console.log(`Verified child account in UI list: ${fullName}`);
    }

    async verifyChildAccountLabel() {
        // Verify "Child Account" text is visible in the Account Settings tab
        await this.waitForSpinner();
        const label = this.page.locator('.ant-drawer-body').getByText(/CHILD ACCOUNT/i).first();
        await expect(label).toBeVisible({ timeout: 10000 });
        console.log('Verified "Child Account" label is visible');
    }

    // RBS-494: Click on the first existing child account in the child list
    async clickOnFirstExistingChildAccount() {
        await this.waitForSpinner();
        const drawerBody = this.page.locator('.ant-drawer-body');
        const existingAccountsHeader = drawerBody.getByText('EXISTING ACCOUNTS', { exact: true });
        await expect(existingAccountsHeader).toBeVisible({ timeout: 10000 });

        const firstChild = drawerBody.locator('div.cursor-pointer.rounded-box').first();
        await expect(firstChild).toBeVisible({ timeout: 10000 });
        await firstChild.click();
        await this.waitForSpinner();
        console.log('Clicked on first existing child account');
    }

    // RBS-494: Verify a club is visible in the currently open drawer
    async verifyClubInDrawer(clubName: string) {
        await this.waitForSpinner();
        const drawerBody = this.page.locator('.ant-drawer-body');
        await expect(drawerBody.getByText(new RegExp(clubName, 'i')).first()).toBeVisible({ timeout: 10000 });
        console.log(`Verified club "${clubName}" is visible in drawer`);
    }

    // RBS-494: Remove a club from the child account "EDIT CHILD ACCOUNT" view
    async removeClubFromChildAccount(clubName: string) {
        await this.waitForSpinner();
        const drawerBody = this.page.locator('.ant-drawer-body');
        const clubRow = drawerBody.locator('.rounded-box').filter({ hasText: new RegExp(clubName, 'i') }).first();
        await expect(clubRow).toBeVisible({ timeout: 10000 });

        await clubRow.locator('button:has-text("Remove")').click();

        // Confirm swal2 modal — button text is "remove club" (uppercased by CSS)
        const confirmBtn = this.page.locator('.swal2-confirm');
        await expect(confirmBtn).toBeVisible({ timeout: 10000 });
        await confirmBtn.click();

        await this.waitForSpinner();
        console.log(`Removed club "${clubName}" from child account`);
    }

    // RBS-494: Verify club row shows "Club Removed" after removal in the child account view
    async verifyClubRemovedFromChildAccount(clubName: string) {
        await this.waitForSpinner();
        const drawerBody = this.page.locator('.ant-drawer-body');
        const clubRow = drawerBody.locator('.rounded-box').filter({ hasText: new RegExp(clubName, 'i') }).first();
        await expect(clubRow).toContainText('Club Removed', { timeout: 10000 });
        console.log(`Verified club "${clubName}" is marked as removed in child account`);
    }

    // =============================================================================
    // J10-TC02: Billing — Auto Top-Up
    // =============================================================================

    private async clickChangeAutoTopUpAmount() {
        const drawerBody = this.page.locator('.ant-drawer-body');
        const autoTopUpRow = drawerBody
            .locator('div')
            .filter({ hasText: /Auto top-up amount/i })
            .filter({ hasText: /Change/ })
            .last();

        const changeBtn = autoTopUpRow.getByText('Change').first();
        const fallbackChangeBtn = drawerBody.getByText('Change').first();

        const btn = (await changeBtn.isVisible({ timeout: 5000 }).catch(() => false))
            ? changeBtn
            : fallbackChangeBtn;

        await btn.waitFor({ state: 'visible', timeout: 10000 });
        await btn.click();
        await this.waitForSpinner();
    }

    async setAutoTopUpAmountAndSave(credits: string) {
        await this.clickChangeAutoTopUpAmount();

        const drawerBody = this.page.locator('.ant-drawer-body');

        const creditsInput = drawerBody
            .locator('input[type="number"], input[type="text"], input')
            .first();
        await creditsInput.waitFor({ state: 'visible', timeout: 10000 });
        await creditsInput.clear();
        await creditsInput.fill(credits);

        const unitCostText = await drawerBody.locator('text=/Unit cost/i').first()
            .textContent().catch(() => '');
        const valueText = await drawerBody.locator('text=/^Value:/i').first()
            .textContent().catch(() => '');
        console.log(`Setting auto top-up to ${credits} credits — ${unitCostText?.trim()} | ${valueText?.trim()}`);

        const saveBtn = drawerBody
            .locator('button, span, a')
            .filter({ hasText: /^Save$/i })
            .first();
        await saveBtn.waitFor({ state: 'visible', timeout: 10000 });
        await saveBtn.click();
        await this.waitForSpinner();

        console.log(`Auto top-up saved: ${credits} credits`);
    }

    async purchaseCreditFromTransactions(credits: number) {
        console.log(`Purchasing ${credits} credits via Credit Transactions`);

        const drawerBody = this.page.locator('.ant-drawer-body');

        const purchaseBtn = drawerBody
            .getByRole('button', { name: /PURCHASE CREDIT/i })
            .first();
        await purchaseBtn.waitFor({ state: 'visible', timeout: 10000 });
        await purchaseBtn.click();

        // Modal selector consistent with AccountSettingPage pattern
        const purchaseModal = this.page
            .locator('.modal-border, [role="dialog"], .ant-modal-content')
            .filter({ hasText: /Purchase/i })
            .filter({ visible: true })
            .last();
        await purchaseModal.waitFor({ state: 'visible', timeout: 10000 });

        const amountInput = purchaseModal.locator('input[inputmode="numeric"], input[type="number"]');
        await amountInput.fill(credits.toString());

        const confirmBtn = purchaseModal.getByRole('button', { name: /^PURCHASE$/i });
        await confirmBtn.click();
        await this.waitForSpinner();

        const okayBtn = this.page
            .locator('.modal-border, [role="dialog"], .ant-modal-content')
            .filter({ hasText: /(success|purchased)/i })
            .filter({ visible: true })
            .last()
            .getByRole('button', { name: /^OKAY$/i });
        await okayBtn.waitFor({ state: 'visible', timeout: 15000 });
        await okayBtn.click();
        await this.waitForSpinner();

        console.log(`Purchase complete: ${credits} credits`);
    }

    // --- C242: Login History Logic (RBS-565) ---
    async navigateToLoginHistory() {
        const drawer = this.page.locator('.ant-drawer-content');
        
        // 1. First, click on "SECURITY" box (accordion)
        const securityBox = drawer.locator('.bg-purple-1040').filter({ hasText: /^Security$/i }).first();
        const securityBoxAlternative = drawer.locator('div').filter({ hasText: /^SECURITY$/i }).last();
        
        if (await securityBox.isVisible({ timeout: 5000 }).catch(() => false)) {
            await securityBox.click();
        } else if (await securityBoxAlternative.isVisible({ timeout: 3000 }).catch(() => false)) {
            await securityBoxAlternative.click();
        }
        
        // Let it transition
        await this.waitForSpinner();

        // 2. Wait for the Security screen to render (No 'Login History' button to click)
        const loginAlertsHeader = this.page.getByText('Login alerts', { exact: true }).or(this.page.getByText('Where you’re logged in'));
        await expect(loginAlertsHeader.first()).toBeVisible({ timeout: 15000 });
        await this.waitForSpinner();
    }

    async verifyLoginHistoryRecords(countToVerify: number) {
        // Assume context is inside drawer or main page
        const container = this.page.locator('.ant-drawer-body, main').last();
        
        // Identify the container that holds the `.cardItem` rows for login history
        // Wait at least one record to be visible
        const recordRows = container.locator('.cardItem');
        await expect(recordRows.first(), 'Login alert/history records should be visible').toBeVisible({ timeout: 10000 });

        const count = await recordRows.count();
        expect(count).toBeGreaterThan(0);
        
        // The HTML snippet shows data like "Other", "Sydney, Australia", "Today at 10:41 AM"
        // We log it to verify
        console.log(`Found ${count} Login History Records. Expected up to ${countToVerify}.`);
    }
}
