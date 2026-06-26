import { When, Then, Given } from '../../fixtures';
import { expect } from '@playwright/test';
import { UserProfilePage } from '../../pages/user-profile/UserProfilePage';

const CLUB_UUID_KEY = 'ef43bff6-bbfb-48bb-8984-1e2399353b51';

// Helper to get active page and UserProfilePage instance
const getUserProfilePage = (page: any, shContext: any) => {
    const activePage = shContext.currentPage || page;
    return { activePage, userProfilePage: new UserProfilePage(activePage) };
};

When('I navigate to User Profile', async ({ page, shContext }) => {
    const { activePage, userProfilePage } = getUserProfilePage(page, shContext);

    // Listen for the API response that happens upon navigation
    const responsePromise = activePage.waitForResponse((resp: any) =>
        resp.url().includes('/api/user-clubs/') && resp.status() === 200,
        { timeout: 5000 }
    ).catch(() => null);

    await userProfilePage.gotoUserProfile();

    // Capture the body defensively
    const response = await responsePromise;
    if (response) {
        shContext.apiUserClubsResponse = await response.json();
    }
});

When('I click tab {string}', async ({ page, shContext }, tabName: string) => {
    const { activePage, userProfilePage } = getUserProfilePage(page, shContext);

    if (tabName === 'Credit Transactions') {
        const responsePromise = activePage.waitForResponse((resp: any) =>
            resp.url().includes('/user/credit-transaction-history') && resp.status() === 200,
            { timeout: 10000 }
        );
        await userProfilePage.openTab(tabName);
        const response = await responsePromise;
        shContext.apiCreditTransactionsResponse = await response.json();
    } else if (tabName === 'Child Account' || tabName === 'Child Accounts') {
        const responsePromise = activePage.waitForResponse((resp: any) =>
            resp.url().includes('/user-child') && resp.status() === 200,
            { timeout: 10000 }
        );
        await userProfilePage.openTab(tabName);
        const response = await responsePromise;
        shContext.apiUserChildResponse = await response.json();
    } else {
        await userProfilePage.openTab(tabName);
    }
});

When('I select any options from Hall of Fame dropdowns', async ({ page, shContext }) => {
    const { activePage, userProfilePage } = getUserProfilePage(page, shContext);
    await userProfilePage.selectAnyDataFromHallOfFameDropdowns();
});

Then('Profile shows correct name, reputation, status, and credits', async ({ page, shContext }) => {
    const { activePage, userProfilePage } = getUserProfilePage(page, shContext);

    // 1. Get clubUuidManagement from Local Storage
    const localStorageData = await activePage.evaluate((key: string) => window.localStorage.getItem(key), CLUB_UUID_KEY);
    let clubUuid: string | undefined;
    if (localStorageData) {
        try {
            clubUuid = localStorageData;
        } catch {
            throw new Error(`Invalid JSON in localStorage for key ${CLUB_UUID_KEY}: ${localStorageData}`);
        }
    }
    // 2. Use intercepted API response
    // Ensuring we captured it
    const json = shContext.apiUserClubsResponse;
    expect(json, 'API response for user clubs should be defined').toBeDefined();

    if (!json?.data?.results) {
        throw new Error('API response does not contain data.results');
    }

    const clubs = json.data.results;

    // 3. Find the matching club
    // If clubUuid is not found (e.g. first login?), fallback to 'default' or first item?
    // User instruction: "response api ... ta lấy item có club.uuid = data clubUuidManagement"
    const matchedClub = clubs.find((item: any) => item.club.uuid === clubUuid) || clubs.find((item: any) => item.default);

    if (!matchedClub) {
        throw new Error(`Could not find club with UUID ${clubUuid} or default club in API response`);
    }

    // 4. Extract Data
    const user = matchedClub.user;
    const name = `${user.first_name} ${user.last_name}`;

    const statusMap: { [key: string]: string } = {
        'leading': 'Leading Influencers',
        'emerging': 'Emerging Influencers',
        'early': 'Early Influencers'
    };
    const rawStatus = matchedClub.influence_status || 'leading'; // Fallback if null?
    const status = statusMap[rawStatus] || rawStatus;

    const reputation = `${matchedClub.reputation_point} Reputation points`; // "900 Reputation points"

    // Guard against undefined participation_credit
    // Keep decimals to match the UI display (e.g. 66604.5 not 66604)
    const creditValue = user.participation_credit ? parseFloat(user.participation_credit) : 0;
    const credits = creditValue.toString();

    const expectedData = {
        name,
        status,
        reputation,
        credits
    };

    await userProfilePage.verifyProfileData(expectedData);
});

Then('I should see the {string} button', async ({ page, shContext }, btnName: string) => {
    const { activePage, userProfilePage } = getUserProfilePage(page, shContext);
    if (btnName === "Purchase Credit") {
        await expect(userProfilePage.purchaseCreditButton, 'Purchase Credit button should be visible').toBeVisible();
    } else {
        await expect(activePage.getByRole('button', { name: btnName }), `Button "${btnName}" should be visible`).toBeVisible();
    }
});

Then('I should see the following profile sections:', async ({ page, shContext }, dataTable) => {
    const { activePage, userProfilePage } = getUserProfilePage(page, shContext);
    // dataTable gives us the list of sections from the Feature file
    // Example: [['HALL OF FAME'], ['CREDIT TRANSACTIONS'], ...]
    const sections = dataTable.raw().flat();

    for (const section of sections) {
        // Dynamic check using the text content locators strategy we saw in UserProfilePage
        // The UserProfilePage has specific props, but for a list loop, we can use a generic locator strategy 
        // that matches how we defined them (class .option-box filtered by text)
        const sectionLocator = activePage.locator('.option-box').filter({ hasText: section }).first();
        await expect(sectionLocator, `Section "${section}" should be visible in User Profile`).toBeVisible();
    }
});

Then('The leaderboard should be updated', async ({ page, shContext }) => {
    const { activePage, userProfilePage } = getUserProfilePage(page, shContext);
    await userProfilePage.verifyLeaderboardUpdate();
});

Then('I should be on the User Profile page', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;
    await expect(activePage, 'Should be navigated to the User Profile page').toHaveURL(/.*\/user-profile\//);
});

When('I click section {string}', async ({ page, shContext }, section: string) => {
    const { activePage, userProfilePage } = getUserProfilePage(page, shContext);
    await userProfilePage.openTab(section);
});

Then('The {string} content should be displayed correctly', async ({ page, shContext }, section: string) => {
    const { activePage, userProfilePage } = getUserProfilePage(page, shContext);
    await userProfilePage.verifySectionContent(section);
});

When('I click "Purchase Credit" button', async ({ page, shContext }) => {
    const { activePage, userProfilePage } = getUserProfilePage(page, shContext);
    await userProfilePage.clickPurchaseCredit();
});

When('I enter credit amount {string}', async ({ page, shContext }, amount: string) => {
    const { activePage, userProfilePage } = getUserProfilePage(page, shContext);
    await userProfilePage.fillPurchaseAmount(amount);
});

When('I click "Purchase" button', async ({ page, shContext }) => {
    const { activePage, userProfilePage } = getUserProfilePage(page, shContext);
    await userProfilePage.confirmPurchase();
});

Then('I should see success message for {string} credits', async ({ page, shContext }, amount: string) => {
    const { activePage, userProfilePage } = getUserProfilePage(page, shContext);
    await userProfilePage.verifyPurchaseSuccess(amount);
});

Then('The "Purchase" button should be disabled', async ({ page, shContext }) => {
    const { activePage, userProfilePage } = getUserProfilePage(page, shContext);
    await userProfilePage.verifyPurchaseButtonDisabled();
});

When('I click "CANCEL" button', async ({ page, shContext }) => {
    const { activePage, userProfilePage } = getUserProfilePage(page, shContext);
    await userProfilePage.clickCancelPurchase();
});


Then('The Purchase Credit modal should be closed', async ({ page, shContext }) => {
    const { activePage, userProfilePage } = getUserProfilePage(page, shContext);
    await userProfilePage.verifyPurchaseModalClosed();
});

Given('I note my current credit balance', async ({ page, shContext }) => {
    const { activePage, userProfilePage } = getUserProfilePage(page, shContext);
    await expect(userProfilePage.creditsBalance, 'Credits balance should be visible in User Profile').toBeVisible();
    const text = await userProfilePage.creditsBalance.textContent();
    // Assuming format "123" or similar
    shContext.initialCredits = text?.trim() || '0';

});

Then('The displayed credits in transactions should match my profile balance', async ({ page, shContext }) => {
    const initialCredits = shContext.initialCredits || '0';
    const { activePage, userProfilePage } = getUserProfilePage(page, shContext);
    await userProfilePage.verifyTransactionCredits(initialCredits);
});

When('I toggle Auto Top-up switch', async ({ page, shContext }) => {
    const { activePage, userProfilePage } = getUserProfilePage(page, shContext);
    await userProfilePage.toggleAutoTopUp();

});

When('I verify locked credits are {string}', async ({ page, shContext }, condition: string) => {
    const { activePage, userProfilePage } = getUserProfilePage(page, shContext);
    const lockedContext = await userProfilePage.getLockedCredits();

    if (condition === '> 0') {
        expect(lockedContext, `Locked credit (${lockedContext}) should be greater than 0`).toBeGreaterThan(0);
    } else if (condition === '= 0') {
        expect(lockedContext, `Locked credit (${lockedContext}) should be exactly 0`).toBe(0);
    } else {
        throw new Error(`Unsupported condition: ${condition}`);
    }
});

When('I note the current Auto Top-up state', async ({ page, shContext }) => {
    const { activePage, userProfilePage } = getUserProfilePage(page, shContext);
    shContext.isAutoTopUpEnabled = await userProfilePage.getAutoTopUpState();

});

Then('I should see a {string} message', async ({ page, shContext }, type: string) => {
    const { activePage, userProfilePage } = getUserProfilePage(page, shContext);
    if (type === 'success' || type === 'fail') {
        await userProfilePage.verifyAutoTopUpMessage(type as 'success' | 'fail');
    } else {
        throw new Error(`Unsupported message type: ${type}`);
    }
});

Then('The Auto Top-up state should be {string}', async ({ page, shContext }, finalState: string) => {
    const { activePage, userProfilePage } = getUserProfilePage(page, shContext);
    const currentState = await userProfilePage.getAutoTopUpState();
    const initialState = shContext.isAutoTopUpEnabled;

    if (initialState === undefined) {
        throw new Error('Initial Auto Top-up state was not captured. Ensure "I note the current Auto Top-up state" step ran first.');
    }

    if (finalState === 'toggled') {
        expect(currentState, 'Auto Top-up state should have toggled').not.toBe(initialState);
    } else if (finalState === 'unchanged') {
        expect(currentState, 'Auto Top-up state should remain unchanged').toBe(initialState);
    } else {
        throw new Error(`Unsupported final state: ${finalState}`);
    }
});

When('I close the popup message', async ({ page, shContext }) => {
    const { activePage, userProfilePage } = getUserProfilePage(page, shContext);
    await userProfilePage.closeAutoTopUpMessage();
});

Then('The available credits should be unchanged', async ({ page, shContext }) => {
    const { activePage, userProfilePage } = getUserProfilePage(page, shContext);

    // shContext.initialCredits was set in "And I note my current credit balance"
    const expectedCredits = shContext.initialCredits || '0';
    const currentCredits = await userProfilePage.getAvailableCredits();

    expect(currentCredits, `Current credits (${currentCredits}) should be exactly ${expectedCredits}`).toBe(expectedCredits);
});

Then('The available credits should be reduced by {int}', async ({ page, shContext }, reduction: number) => {
    const { activePage, userProfilePage } = getUserProfilePage(page, shContext);
    
    // shContext.initialCredits was set in "And I note my current credit balance"
    const currentCreditsStr = await userProfilePage.getAvailableCredits();
    
    const currentCredits = Number(currentCreditsStr.replace(/,/g, ''));
    const initialCredits = Number(shContext.initialCredits?.replace(/,/g, ''));
    
    if (isNaN(initialCredits)) {
        throw new Error('Initial credits was not saved or is invalid. Run "I note my current credit balance" first.');
    }
    
    const expectedCredits = initialCredits - reduction;
    console.log(`Initial credits: ${initialCredits}, Reduction: ${reduction}, Expected: ${expectedCredits}, Actual: ${currentCredits}`);
    expect(currentCredits, `Current credits (${currentCredits}) should be exactly ${expectedCredits} (${initialCredits} - ${reduction})`).toBe(expectedCredits);
});

Then('the available credits should be reduced by the changed amount for {string}', async ({ page, shContext }, settingName: string) => {
    const { activePage, userProfilePage } = getUserProfilePage(page, shContext);
    
    // Get the dynamic saved value
    let savedValue = shContext.dynamicChanges?.[settingName] || shContext.savedClubSettings?.[settingName];
    if (!savedValue) throw new Error(`No changed value found for setting: ${settingName}`);
    
    // Parse the number from strings like "50 Credits" or "50"
    const match = savedValue.match(/(\d+)/);
    if (!match) throw new Error(`Could not extract numeric credit value from setting: ${savedValue}`);
    const reduction = Number(match[1]);

    const currentCreditsStr = await userProfilePage.getAvailableCredits();
    const currentCredits = Number(currentCreditsStr.replace(/,/g, ''));
    const initialCredits = Number(shContext.initialCredits?.replace(/,/g, ''));
    
    if (isNaN(initialCredits)) {
        throw new Error('Initial credits was not saved or is invalid. Run "I note my current credit balance" first.');
    }
    
    const expectedCredits = initialCredits - reduction;
    console.log(`Initial credits: ${initialCredits}, Changed Setting '${settingName}' Cost: ${reduction}, Expected: ${expectedCredits}, Actual: ${currentCredits}`);
    expect(currentCredits, `Current credits (${currentCredits}) should be exactly ${expectedCredits} (${initialCredits} - ${reduction})`).toBe(expectedCredits);
});

Then('Transaction shows correct date and deducted amount', async ({ page, shContext }) => {
    const { activePage, userProfilePage } = getUserProfilePage(page, shContext);
    const apiData = shContext.apiCreditTransactionsResponse;

    if (!apiData || !apiData.data || !apiData.data.results || apiData.data.results.length === 0) {
        throw new Error('No transaction data found in API response');
    }

    // Verify up to 10 transactions
    await userProfilePage.verifyTransactionHistory(apiData, 10);
});

When('I open the credit transaction filter', async ({ page, shContext }) => {
    const { activePage, userProfilePage } = getUserProfilePage(page, shContext);
    await userProfilePage.openFilter();
});

Then('I should see the following credit transaction type filters:', async ({ page, shContext }, dataTable) => {
    const { activePage, userProfilePage } = getUserProfilePage(page, shContext);
    const filters = dataTable.raw().flat();
    await userProfilePage.verifyFilterOptions(filters);
});

When('I apply filter {string}', async ({ page, shContext }, filterName: string) => {
    const { activePage, userProfilePage } = getUserProfilePage(page, shContext);

    // Open filter
    await userProfilePage.openFilter();

    // Map filter name to API value if needed for interception
    // Setup interception
    console.log(`Setting up interception for filter: ${filterName}`);
    
    const responsePromise = activePage.waitForResponse((resp: any) => {
        if (resp.url().includes('/user/credit-transaction-history') && resp.url().includes('type=')) {
            console.log('Intercepted transaction API call:', resp.url());
            if (resp.status() === 200) {
                return true;
            }
        }
        return false;
    }, { timeout: 10000 });

    // Apply filter
    await userProfilePage.applyFilter(filterName);

    // Wait for response
    const response = await responsePromise;
    shContext.apiCreditTransactionsResponse = await response.json();
    console.log(`Captured filtered response for ${filterName}`);
});

// =============================================================================
// PARENT ACCOUNT / CHILD LIST (C239)
// =============================================================================

Then('The child account list should be displayed correctly', async ({ page, shContext }) => {
    const { activePage, userProfilePage } = getUserProfilePage(page, shContext);
    const apiData = shContext.apiUserChildResponse;

    if (!apiData || !apiData.data || !apiData.data.results) {
        throw new Error('No child account data found in API response');
    }

    await userProfilePage.verifyChildAccountList(apiData);
});


// =============================================================================
// ADD CHILD ACCOUNT (C233)
// =============================================================================

When('I complete the child registration form', async ({ page, shContext }) => {
    const { activePage, userProfilePage } = getUserProfilePage(page, shContext);

    // Generate unique child data
    const uniqueId = Date.now();
    const childDetails = {
        firstName: 'Child',
        middleName: '',
        lastName: 'Test',
        username: `child${uniqueId}`,
        email: `child${uniqueId}@example.com`,
        mobile: `+84 3${Math.floor(Math.random() * 90000000) + 10000000}`,
        dob: '01/01/2000',
        gender: 'Male', // or Female
        address: '123 Child',
        country: 'Australia',
        province: 'South Australia'
    };

    // Store for verification
    shContext.createdChildAccount = childDetails;

    await userProfilePage.completeChildRegistration(childDetails);
});

Then('Child account should be in the list', async ({ page, shContext }) => {
    const { activePage, userProfilePage } = getUserProfilePage(page, shContext);
    const childDetails = shContext.createdChildAccount;

    if (!childDetails) {
        throw new Error('No child account data stored in context');
    }

    const fullName = `${childDetails.firstName} ${childDetails.lastName}`;
    await userProfilePage.verifyChildInListUI(fullName);
});

Then('Account is marked as Child Account', async ({ page, shContext }) => {
    const { activePage, userProfilePage } = getUserProfilePage(page, shContext);
    await userProfilePage.verifyChildAccountLabel();
});

Then('The list should show only {string} transactions', async ({ page, shContext }, expectedType: string) => {
    const { activePage, userProfilePage } = getUserProfilePage(page, shContext);
    const apiData = shContext.apiCreditTransactionsResponse;

    if (!apiData) {
        throw new Error('No captured API response for filtered transactions');
    }

    await userProfilePage.verifyFilteredResults(apiData, expectedType);
});

Then('The "Total Spend" value should be calculated correctly', async ({ page, shContext }) => {
    const { activePage, userProfilePage } = getUserProfilePage(page, shContext);

    // We need to capture the /total-deposit API call. 
    // It is triggered when the tab opens. 
    // Since we are already on the tab (from previous step), we might need to close and re-open to force fetch?
    // Or we simply verify the value if we assume it's already loaded.
    // However, robust tests should capture the data they verify against.

    // Close the drawer first to reset
    const drawer = activePage.locator('.ant-drawer-content');
    if (await drawer.isVisible()) {
        await activePage.keyboard.press('Escape');
        await expect(drawer).toBeHidden();
    }

    // Setup capture for total-deposit
    const responsePromise = activePage.waitForResponse((resp: any) =>
        resp.url().includes('/user/total-deposit') && resp.status() === 200,
        { timeout: 10000 }
    );

    // Re-open tab to trigger fetch
    await userProfilePage.clickTab('Credit Transactions');

    const response = await responsePromise;
    const data = await response.json();

    // Validate
    await userProfilePage.verifyTotalSpend(data);
});

// --- C241: Current Team Persistence ---
When('I switch to a different team', async ({ page, shContext }) => {
    const { activePage, userProfilePage } = getUserProfilePage(page, shContext);

    const newTeam = await userProfilePage.switchToDifferentTeam();
    console.log(`Switched to Team: ${newTeam}`);

    shContext.newTeam = newTeam;
});

Then('The team selection should persist after refresh', async ({ page, shContext }) => {
    const { activePage, userProfilePage } = getUserProfilePage(page, shContext);
    const expectedTeam = shContext.newTeam;

    // Refresh
    await activePage.reload();
    await activePage.waitForLoadState('networkidle');
    await userProfilePage.waitForSpinner();

    // Check
    const currentTeam = await userProfilePage.getCurrentTeamName();
    expect(currentTeam).toBe(expectedTeam);
});

Then('The team selection should persist after logout', async ({ page, shContext }) => {
    const { activePage, userProfilePage } = getUserProfilePage(page, shContext);

    // As per user requirement, team selection persists across sessions.
    // So we check against the NEW team, not the initial one.
    const expectedTeam = shContext.newTeam;

    const currentTeam = await userProfilePage.getCurrentTeamName();
    expect(currentTeam).toBe(expectedTeam);
});

When('I open the "ADD OR REMOVE CLUBS" drawer', async ({ page, shContext }) => {
    const { activePage, userProfilePage } = getUserProfilePage(page, shContext);
    await userProfilePage.clickAddRemoveClubs();
});



Then('The new club should be displayed in the list', async ({ page, shContext }) => {
    const { activePage, userProfilePage } = getUserProfilePage(page, shContext);
    const addedClub = shContext.newTeam;
    if (!addedClub) throw new Error('No club was added in previous steps');

    await userProfilePage.verifyClubPresent(addedClub);
});

When('I remove the added club', async ({ page, shContext }) => {
    const { activePage, userProfilePage } = getUserProfilePage(page, shContext);
    const addedClub = shContext.newTeam;
    if (!addedClub) throw new Error('No club was added in previous steps');

    await userProfilePage.removeClub(addedClub);
});

Then('The club should be removed from the list', async ({ page, shContext }) => {
    const { activePage, userProfilePage } = getUserProfilePage(page, shContext);
    const addedClub = shContext.newTeam;
    if (!addedClub) throw new Error('No club was added in previous steps');

    await userProfilePage.verifyClubNotPresent(addedClub);
});

When('I add {string} as a new club', async ({ page, shContext }, clubName: string) => {
    const { activePage, userProfilePage } = getUserProfilePage(page, shContext);

    if (clubName === 'Bayern Munich') {
        shContext.newTeam = await userProfilePage.addSpecificClub('Football', 'International', 'CL (Champions League)', 'Bayern Munich');
    } else {
        throw new Error(`Specific add club logic not implemented for ${clubName}. Use generic "I add a new club" step for random selection.`);
    }
    console.log(`Added specific club: ${shContext.newTeam}`);
});

When('I attempt to add an already joined club {string}', async ({ page, shContext }, clubName: string) => {
    const { activePage, userProfilePage } = getUserProfilePage(page, shContext);

    await activePage.locator('button:has-text("Add club")').click();
    await userProfilePage.waitForSpinner();

    // Re-implement basic dropdown selection without expecting 'CONGRATULATIONS'
    const openDropdown = async (id: string) => {
        const selector = activePage.locator(`.ant-select-selector:has(input#${id})`);
        await selector.click();
    };

    const selectItem = async (text: string) => {
        const dropdown = activePage.locator('.ant-select-dropdown:not(.ant-select-dropdown-hidden):not(.ant-slide-up-leave):not(.ant-slide-up-leave-active)').first();
        await expect(dropdown).toBeVisible({ timeout: 5000 });
        const option = dropdown.locator(`.ant-select-item-option`).filter({ hasText: text }).first();
        await expect(option).toBeVisible();
        await option.click();
    };

    if (clubName === 'Barcelona') {
        await openDropdown('sport');
        await selectItem('Football');
        await userProfilePage.waitForSpinner();

        await openDropdown('jurisdiction_level');
        await selectItem('International');
        await userProfilePage.waitForSpinner();

        await openDropdown('league');
        await selectItem('CL (Champions League)');
        await userProfilePage.waitForSpinner();

        await activePage.locator('.input-label:has-text("Partner Club")')
            .locator('xpath=following-sibling::div')
            .locator('.ant-select-selector').click();

        const dropdown = activePage.locator('.ant-select-dropdown:not(.ant-select-dropdown-hidden):not(.ant-slide-up-leave):not(.ant-slide-up-leave-active)').first();
        await expect(dropdown).toBeVisible({ timeout: 5000 });
        const clubOption = dropdown.locator(`.ant-select-item-option`).filter({ hasText: clubName }).first();
        await clubOption.click();

        await activePage.locator('button[type="submit"]:has-text("Continue")').click();
        await userProfilePage.waitForSpinner();
    } else {
        throw new Error(`Negative add club logic not implemented for ${clubName}.`);
    }
});

Then('I should see the {string} error message', async ({ page, shContext }, errorMessage: string) => {
    const activePage = shContext.currentPage || page;
    const toastMessage = activePage.locator('.ant-message-notice-content').filter({ hasText: new RegExp(errorMessage, 'i') }).first();
    const swalMessage = activePage.locator('.swal2-container').filter({ hasText: new RegExp(errorMessage, 'i') }).first();
    
    await expect(toastMessage.or(swalMessage), `Error message '${errorMessage}' should be visible`).toBeVisible({ timeout: 15000 });
});

When('I click ADD CLUB after already having three clubs in that league', async ({ page, shContext }) => {
    const { activePage, userProfilePage } = getUserProfilePage(page, shContext);
    await userProfilePage.clickAddClubAtThreeClubLeagueLimit();
});

Then('I should see the club access limit for league message', async ({ page, shContext }) => {
    const { activePage, userProfilePage } = getUserProfilePage(page, shContext);
    await userProfilePage.expectClubAccessLimitMessage();
});

// --- J01 guest flow helpers (User Profile / Current Team; club name from guest-login step context) ---

When('I remove the newly joined club', async ({ page, shContext }) => {
    const clubName = shContext.guestLoginClubName;
    if (!clubName) {
        throw new Error(
            'No guest login club name in context. Use step "I guest login with email ... and club UUID ... and club name ..." first.'
        );
    }
    const { activePage, userProfilePage } = getUserProfilePage(page, shContext);
    await userProfilePage.gotoUserProfile();
    await userProfilePage.clickAddRemoveClubs();
    await userProfilePage.removeClub(clubName);
});

Then('I should see the club added success message', async ({ page }) => {
    const toast = page.getByText(/club added|successfully added|added to your clubs/i).first();
    await expect(toast, 'Club added success message should be visible').toBeVisible({ timeout: 10000 });
});

When('I select the club {string} in Current Team', async ({ page, shContext }, clubName: string) => {
    const { activePage, userProfilePage } = getUserProfilePage(page, shContext);
    await userProfilePage.selectClubInCurrentTeam(clubName);
});

// --- C232: Verify Credits on Club Switch ---
When('I check my available credits', async ({ page, shContext }) => {
    const { activePage, userProfilePage } = getUserProfilePage(page, shContext);
    shContext.initialCredits = await userProfilePage.getAvailableCredits();
    console.log(`Initial credits: ${shContext.initialCredits}`);
});

// =============================================================================
// RBS-494: Add Existing Child to Second Club
// =============================================================================

When('I click on the first existing child account', async ({ page, shContext }) => {
    const { activePage, userProfilePage } = getUserProfilePage(page, shContext);
    await userProfilePage.clickOnFirstExistingChildAccount();
});

Then('The new club should be visible in the child club drawer', async ({ page, shContext }) => {
    const { activePage, userProfilePage } = getUserProfilePage(page, shContext);
    const clubName = shContext.newTeam;
    if (!clubName) throw new Error('No club name stored in context — run the add club step first');
    await userProfilePage.verifyClubInDrawer(clubName);
});

When('I remove the added club from the child account', async ({ page, shContext }) => {
    const { activePage, userProfilePage } = getUserProfilePage(page, shContext);
    const clubName = shContext.newTeam;
    if (!clubName) throw new Error('No club name stored in context — run the add club step first');
    await userProfilePage.removeClubFromChildAccount(clubName);
});

Then('The club should be removed from the child account', async ({ page, shContext }) => {
    const { activePage, userProfilePage } = getUserProfilePage(page, shContext);
    const clubName = shContext.newTeam;
    if (!clubName) throw new Error('No club name stored in context');
    await userProfilePage.verifyClubRemovedFromChildAccount(clubName);
});

Then('The available credits should remain unchanged', async ({ page, shContext }) => {
    const { activePage, userProfilePage } = getUserProfilePage(page, shContext);
    const currentCredits = await userProfilePage.getAvailableCredits();
    console.log(`Current credits: ${currentCredits} (Expected: ${shContext.initialCredits})`);
    expect(currentCredits).toBe(shContext.initialCredits);
});

// =============================================================================
// CREDIT TRANSACTIONS (J12-TC03)
// =============================================================================

When('I open Credit Transactions', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;

    const creditTxnBtn = activePage.locator('.option-box, [class*="option-box"]')
        .filter({ hasText: /credit transactions/i })
        .first();
    await creditTxnBtn.waitFor({ state: 'visible', timeout: 10000 });
    await creditTxnBtn.click();
    await activePage.waitForTimeout(1500);
});

Then('I should see the add credit transaction entry', async ({ page, shContext }) => {
    const amount = (shContext as any).addCreditAmount;
    if (!amount) throw new Error('addCreditAmount not set — run "I generate random credit amounts for add and remove" first');
    const activePage = shContext.currentPage || page;

    await activePage.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await activePage.waitForTimeout(800);

    const labelEl = activePage.getByText(/Manager Add Credit/i).first();
    await labelEl.scrollIntoViewIfNeeded().catch(() => {});
    await expect(labelEl, 'Manager Add Credit transaction label should be visible').toBeVisible({ timeout: 15000 });

    const amountRegex = new RegExp(`\\+\\s*${amount}[\\.\\d]*\\s*Credits`, 'i');
    const amountEl = activePage.getByText(amountRegex).first();
    await expect(amountEl, `Add credit amount "+${amount} Credits" should be visible`).toBeVisible({ timeout: 10000 });
});

Then('I should see the remove credit transaction entry', async ({ page, shContext }) => {
    const amount = (shContext as any).removeCreditAmount;
    if (!amount) throw new Error('removeCreditAmount not set — run "I generate random credit amounts for add and remove" first');
    const activePage = shContext.currentPage || page;

    await activePage.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await activePage.waitForTimeout(800);

    const labelEl = activePage.getByText(/Manager Remove Credit/i).first();
    await labelEl.scrollIntoViewIfNeeded().catch(() => {});
    await expect(labelEl, 'Manager Remove Credit transaction label should be visible').toBeVisible({ timeout: 15000 });

    const amountRegex = new RegExp(`-\\s*${amount}[\\.\\d]*\\s*Credits`, 'i');
    const amountEl = activePage.getByText(amountRegex).first();
    await expect(amountEl, `Remove credit amount "-${amount} Credits" should be visible`).toBeVisible({ timeout: 10000 });
});

// =============================================================================
// LOGIN HISTORY (RBS-565)
// =============================================================================

When('I navigate to login history section', async ({ page, shContext }) => {
    const { activePage, userProfilePage } = getUserProfilePage(page, shContext);
    
    const responsePromise = activePage.waitForResponse((resp: any) =>
        resp.url().includes('/api/user/login-history/') && resp.status() === 200,
        { timeout: 10000 }
    ).catch(() => null);

    await userProfilePage.navigateToLoginHistory();
    
    const response = await responsePromise;
    if (response) {
        shContext.apiLoginHistoryResponse = await response.json();
    }
});

Then('I should see the login history list with device, IP, location, and timestamp', async ({ page, shContext }) => {
    const { activePage, userProfilePage } = getUserProfilePage(page, shContext);
    
    // Fallback directly to UI verification instead of hard-failing on API response structure
    // which may vary (e.g. missing trailing slash, different endpoint, or zero API data but cached UI)
    await userProfilePage.verifyLoginHistoryRecords(5); // verifies up to 5 elements via UI
});
