import { Given, When, Then } from '../../fixtures';
import { expect, Page, Locator } from '@playwright/test';
import { ClubSettingsMembersPage, ClubProposalsPage, ManageCreditsCard } from '../../pages/manager/ClubSettingsMembersPage';
import { getTestAccount } from '../../test-accounts';
import * as path from 'path';
import * as fs from 'fs';

const TEST_IMAGE_PATH = path.join(__dirname, '../../fixtures/puma1.jpg');

const getProposalsPage = (page: any, shContext: any) => new ClubProposalsPage(shContext.currentPage || page);

// =============================================================================
// CSV EXPORT
// =============================================================================

const CSV_REQUIRED_COLUMNS = ['UUID', 'Name', 'Email', 'Points', 'Credits', 'Status', 'Mobile Number', 'Date Joined'];

let downloadedCsvContent: string = '';

When('I select all members in the member list', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;

    // Wait for network and spinner to settle before checking the checkbox state
    await activePage.waitForLoadState('domcontentloaded');
    await activePage.locator('.ant-spin-spinning').waitFor({ state: 'hidden', timeout: 30000 }).catch(() => {});

    // Wait until at least one generic checkbox (either header or row) is in the DOM
    const selectAllCheckbox = activePage.locator('thead th input[type="checkbox"], th input.ant-checkbox-input, .ant-table-selection-column input[type="checkbox"]').first();
    await selectAllCheckbox.waitFor({ state: 'attached', timeout: 30000 });

    // Wait for the table data to be populated (the checkbox is typically disabled when loading/empty)
    await activePage.waitForFunction(
        () => {
            const cb = document.querySelector('thead th input[type="checkbox"], th input.ant-checkbox-input, .ant-table-selection-column input[type="checkbox"]') as HTMLInputElement;
            return cb && !cb.disabled;
        },
        { timeout: 30000 }
    );

    await selectAllCheckbox.check({ force: true });
    await activePage.waitForTimeout(500);
});

When('I download the member list as CSV', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;
    const downloadPromise = activePage.waitForEvent('download', { timeout: 15000 });

    const downloadCsvBtn = activePage.locator('[class*="cursor-pointer"]')
        .filter({ hasText: /^Download CSV$/ })
        .filter({ visible: true })
        .first();
    await downloadCsvBtn.waitFor({ state: 'visible', timeout: 10000 });
    await downloadCsvBtn.click();

    const download = await downloadPromise;
    const filePath = await download.path();
    downloadedCsvContent = fs.readFileSync(filePath!, 'utf-8');
});

Then('the downloaded CSV should contain the required member columns', async () => {
    const firstLine = downloadedCsvContent.split('\n')[0].trim();
    for (const column of CSV_REQUIRED_COLUMNS) {
        expect(firstLine, `CSV header should contain column "${column}"`).toContain(column);
    }
});

// =============================================================================
// CLUB SETTINGS NAVIGATION
// =============================================================================

When('I go to club settings', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;
    await activePage.goto('/en/club-settings');
    await activePage.waitForLoadState('domcontentloaded');
    await activePage.waitForTimeout(1000); // Allow React to hydrate
});

// =============================================================================
// CLUB SETTINGS - MEMBERS TAB
// =============================================================================

When('I click the {string} tab in Club Settings', async ({ page, shContext }, tabName: string) => {
    const activePage = shContext.currentPage || page;

    for (let attempt = 0; attempt < 3; attempt++) {
        // Dismiss any lingering error modals from initial page load
        const failModalCloseButton = activePage.locator('.swal2-popup').getByRole('button', { name: /close/i })
            .or(activePage.locator('.swal2-confirm'))
            .or(activePage.locator('[role="dialog"]').getByRole('button', { name: /close/i })).first();
        
        if (await failModalCloseButton.isVisible({ timeout: 2000 }).catch(() => false)) {
            await failModalCloseButton.click({ force: true });
            await activePage.waitForTimeout(500);
        }

        const tab = activePage.locator('div, button, span')
            .filter({ hasText: new RegExp(`^\\s*${tabName}\\s*$`, 'i') })
            .filter({ visible: true })
            .first();

        await tab.waitFor({ state: 'visible', timeout: 10000 });
        
        // Use force click so it doesn't hang waiting for pointer events if a ghost modal or spinner intercepts it.
        // We set a short timeout here to avoid blocking execution indefinitely.
        await tab.click({ force: true, timeout: 5000 }).catch((e: any) => console.log('Tab click error:', e.message));
        
        await activePage.locator('.ant-spin-spinning').waitFor({ state: 'hidden', timeout: 15000 }).catch(() => {});
        await activePage.waitForTimeout(1000);

        // Verify if the tab content actually loaded. For 'Members', it should have the search box or table.
        if (tabName.toLowerCase() === 'members') {
            // Check if the Fail modal popped up from clicking
            if (await failModalCloseButton.isVisible({ timeout: 2000 }).catch(() => false)) {
                console.log(`[Attempt ${attempt + 1}] Fail modal detected after clicking. Retrying...`);
                await failModalCloseButton.click({ force: true });
                await activePage.waitForTimeout(500);
                
                if (attempt === 2) {
                    throw new Error(`Failed to safely load ${tabName} tab content after 3 attempts due to transient API errors.`);
                }
                
                await activePage.reload({ waitUntil: 'domcontentloaded' });
                await activePage.waitForTimeout(2000);
                continue;
            }

            // Check if "No data" placeholder appears
            const noData = activePage.locator('.ant-empty-description, .ant-table-placeholder').filter({ hasText: /No data|No Results/i });
            if (await noData.isVisible({ timeout: 3000 }).catch(() => false)) {
                console.log(`[Attempt ${attempt + 1}] Members tab loaded with 'No data'. Retrying...`);
                
                if (attempt === 2) {
                    throw new Error(`Failed to load ${tabName} data after 3 attempts due to transient API errors.`);
                }
                
                await activePage.reload({ waitUntil: 'domcontentloaded' });
                await activePage.waitForTimeout(2000);
                continue;
            }

            // Ensure table data is really loaded via rows
            const hasRows = await activePage.locator('tbody tr[class*="table-row"], table tbody tr').count() > 0;
            if (!hasRows) {
                 console.log(`[Attempt ${attempt + 1}] No rows detected in table. Retrying...`);
                 
                 if (attempt === 2) {
                     throw new Error(`No member rows found after 3 attempts.`);
                 }
                 
                 await activePage.reload({ waitUntil: 'domcontentloaded' });
                 await activePage.waitForTimeout(2000);
                 continue;
            }
            
            break; // Successfully switched and populated
        } else {
            break; // Other tabs, assume success
        }
        
        console.log(`[Attempt ${attempt + 1}] Tab did not seem to switch or content did not load. Retrying click...`);
        
        if (attempt === 2) {
            throw new Error(`Failed to load ${tabName} tab content after 3 attempts due to transient API errors.`);
        }
    }
});

When('I find and open member with email {string} in the member list', async ({ page, shContext }, email: string) => {
    const activePage = shContext.currentPage || page;
    const clubSettingsPage = new ClubSettingsMembersPage(activePage);
    await clubSettingsPage.findAndOpenMemberByEmail(email);
});

When('I find and open member {string} in the member list', async ({ page, shContext }, accountId: string) => {
    const activePage = shContext.currentPage || page;
    const clubSettingsPage = new ClubSettingsMembersPage(activePage);
    const { email } = getTestAccount(accountId);
    await clubSettingsPage.findAndOpenMemberByEmail(email);
});

When('I click the member options button', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;
    const clubSettingsPage = new ClubSettingsMembersPage(activePage);
    await clubSettingsPage.clickOptionsButton();
});

When('I select {string} from member options', async ({ page, shContext }, option: string) => {
    const activePage = shContext.currentPage || page;
    const optionRegex = new RegExp(option, 'i');

    // Ant Design renders dropdown menus in a <body> portal — search the full page
    let menuItem = activePage.locator('li[data-menu-id]').filter({ hasText: optionRegex }).first();

    if (await menuItem.count() === 0) {
        menuItem = activePage.locator('li.ant-dropdown-menu-item, li[role="menuitem"]')
            .filter({ hasText: optionRegex })
            .first();
    }

    if (await menuItem.count() === 0) {
        menuItem = activePage.locator('li').filter({ hasText: optionRegex }).first();
    }

    await menuItem.waitFor({ state: 'visible', timeout: 8000 });
    await menuItem.click();
});

When('I restrict the member account if not already restricted', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;
    const clubSettingsPage = new ClubSettingsMembersPage(activePage);

    const alreadyRestricted = await clubSettingsPage.isAccountAlreadyRestricted();
    if (alreadyRestricted) {
        console.log('Account is already restricted — skipping restriction step');
        return;
    }

    await clubSettingsPage.clickOptionsButton();

    const optionRegex = /Restrict Account/i;
    let menuItem = activePage.locator('li[data-menu-id]').filter({ hasText: optionRegex }).first();
    if (await menuItem.count() === 0) {
        menuItem = activePage.locator('li.ant-dropdown-menu-item, li[role="menuitem"]')
            .filter({ hasText: optionRegex })
            .first();
    }

    await menuItem.waitFor({ state: 'visible', timeout: 8000 });
    await menuItem.click();
    await clubSettingsPage.confirmRestrictionIfPrompted();
});

When('I confirm removing the restriction', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;
    await activePage.waitForTimeout(500);

    const confirmBtn = activePage
        .locator('button.ok-button, .ant-modal-content button.ok-button, .modal-body .ok-button')
        .filter({ visible: true })
        .first();

    await confirmBtn.waitFor({ state: 'visible', timeout: 8000 });
    await confirmBtn.click();
    await activePage.waitForLoadState('domcontentloaded');
    await activePage.waitForTimeout(1000); // Wait for modal to disappear and backend call
});

When('I open Account Settings', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;
    const accountSettingsBtn = activePage
        .locator('div, p, span')
        .filter({ hasText: /^ACCOUNT SETTINGS$/i })
        .last();
    await accountSettingsBtn.scrollIntoViewIfNeeded();
    await accountSettingsBtn.click({ force: true });
    await activePage.waitForTimeout(1000);
});

// =============================================================================
// CLUB SETTINGS - VOTING THRESHOLDS
// =============================================================================

const PROPOSAL_THRESHOLD_NAMES = [
    'Position Proposals',
    'On-Field Decision Proposals',
    'Off-Field Decision Proposals',
    'Management Decision Proposals',
    'Reject Veto Proposals',
];

const MEMBER_ROW_SELECTOR = 'table tbody tr, .ant-table-row, .ant-list-item, [role="row"]';

// Module-level store for threshold values saved during a test run
let savedVotingThresholds: Record<string, number> = {};

function getThresholdSliderHandle(activePage: Page, thresholdName: string): Locator {
    // Finds the slider handle that immediately follows the threshold label in the DOM
    return activePage.locator(
        `xpath=//*[normalize-space(text())='${thresholdName}']/following::div[@role='slider'][1]`
    );
}

async function readThresholdValue(activePage: Page, thresholdName: string): Promise<number> {
    const handle = getThresholdSliderHandle(activePage, thresholdName);
    await handle.scrollIntoViewIfNeeded();
    await handle.waitFor({ state: 'visible', timeout: 10000 });
    return parseInt((await handle.getAttribute('aria-valuenow')) ?? '0', 10);
}

async function setThresholdValue(activePage: Page, thresholdName: string, targetValue: number): Promise<void> {
    const handle = getThresholdSliderHandle(activePage, thresholdName);
    await handle.scrollIntoViewIfNeeded();
    await handle.waitFor({ state: 'visible', timeout: 10000 });

    // Retry up to 3 times in case some keypresses are dropped
    for (let attempt = 0; attempt < 3; attempt++) {
        const current = parseInt((await handle.getAttribute('aria-valuenow')) ?? '0', 10);
        const diff = targetValue - current;
        if (diff === 0) return;

        await handle.click();
        const key = diff > 0 ? 'ArrowRight' : 'ArrowLeft';
        for (let i = 0; i < Math.abs(diff); i++) {
            await handle.press(key);
            await activePage.waitForTimeout(50);
        }
        await activePage.waitForTimeout(300);
    }
}

When('I save the current voting thresholds for proposals', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;
    savedVotingThresholds = {};
    for (const name of PROPOSAL_THRESHOLD_NAMES) {
        savedVotingThresholds[name] = await readThresholdValue(activePage, name);
    }
    console.log('Saved voting thresholds:', savedVotingThresholds);
});

When('I set the {string} voting threshold to {string}', async ({ page, shContext }, thresholdName: string, value: string) => {
    const activePage = shContext.currentPage || page;
    await setThresholdValue(activePage, thresholdName, parseInt(value, 10));
});

Then('the {string} voting threshold should be {string}', async ({ page, shContext }, thresholdName: string, expected: string) => {
    const activePage = shContext.currentPage || page;
    const actual = await readThresholdValue(activePage, thresholdName);
    expect(actual).toBe(parseInt(expected, 10));
});

When('I restore the saved voting thresholds for proposals', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;
    for (const [name, value] of Object.entries(savedVotingThresholds)) {
        await setThresholdValue(activePage, name, value);
    }
});

Then('the voting thresholds should match the original values', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;
    for (const [name, expected] of Object.entries(savedVotingThresholds)) {
        const actual = await readThresholdValue(activePage, name);
        expect(actual).toBe(expected);
    }
});

Then('the member list should be visible', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;
    const memberRows = activePage.locator(MEMBER_ROW_SELECTOR).filter({ visible: true });
    await memberRows.first().waitFor({ state: 'visible', timeout: 15000 });
    expect(await memberRows.count()).toBeGreaterThan(0);
});

// =============================================================================
// CLUB SETTINGS - GENERIC DROPDOWNS & INPUTS
// =============================================================================

function getSubTitleLabel(activePage: Page, labelText: string): Locator {
    return activePage.locator('.sub-title').filter({ hasText: new RegExp(`^\\s*${labelText}\\s*$`, 'i') }).first();
}

When('I save the value for {string}', async ({ page, shContext }, labelText: string) => {
    const activePage = shContext.currentPage || page;
    const label = getSubTitleLabel(activePage, labelText);
    await label.scrollIntoViewIfNeeded();

    if (!shContext.savedClubSettings) {
        shContext.savedClubSettings = {};
    }

    // Try finding an ant-select first (sibling or wrapper logic). 
    // In Ant Design, select/input is usually next to the label or follows it closely.
    const selectItem = activePage.locator('xpath=.//*[contains(@class, "sub-title")]').filter({ hasText: new RegExp(`^\\s*${labelText}\\s*$`, 'i') }).locator('xpath=./following::div[contains(@class, "ant-select-selector")][1]//span[@class="ant-select-selection-item"]').first();
    
    if (await selectItem.count() > 0) {
        shContext.savedClubSettings[labelText] = await selectItem.innerText();
        console.log(`Saved Dropdown ${labelText} = ${shContext.savedClubSettings[labelText]}`);
        return;
    }

    // Try finding an input number
    const inputItem = activePage.locator('xpath=.//*[contains(@class, "sub-title")]').filter({ hasText: new RegExp(`^\\s*${labelText}\\s*$`, 'i') }).locator('xpath=./following::input[contains(@class, "ant-input-number-input")][1]').first();
    if (await inputItem.count() > 0) {
        shContext.savedClubSettings[labelText] = await inputItem.inputValue();
        console.log(`Saved Input ${labelText} = ${shContext.savedClubSettings[labelText]}`);
        return;
    }

    throw new Error(`Could not find a value element corresponding to label: ${labelText}`);
});

When('I set the setting for {string} to {string}', async ({ page, shContext }, labelText: string, value: string) => {
    const activePage = shContext.currentPage || page;
    const label = getSubTitleLabel(activePage, labelText);
    await label.scrollIntoViewIfNeeded();

    const selectContainer = activePage.locator('xpath=.//*[contains(@class, "sub-title")]').filter({ hasText: new RegExp(`^\\s*${labelText}\\s*$`, 'i') }).locator('xpath=./following::div[contains(@class, "ant-select-selector")][1]').first();
    if (await selectContainer.count() > 0) {
        await selectContainer.click({ force: true });
        await activePage.waitForTimeout(500);
        // Find option by title or text
        const option = activePage.locator(`.ant-select-item-option[title="${value}"], .ant-select-item-option[title="${value} "], .ant-select-item-option:has-text("${value}")`).filter({ visible: true }).first();
        await option.scrollIntoViewIfNeeded();
        await option.click({ force: true });
        await activePage.waitForTimeout(500);
        return;
    }

    // Check if it's ant-input-number
    const inputItem = activePage.locator('xpath=.//*[contains(@class, "sub-title")]').filter({ hasText: new RegExp(`^\\s*${labelText}\\s*$`, 'i') }).locator('xpath=./following::input[contains(@class, "ant-input-number-input")][1]').first();
    if (await inputItem.count() > 0) {
        await inputItem.fill(value);
        await inputItem.press('Enter');
        return;
    }

    throw new Error(`Could not find an input element corresponding to label: ${labelText}`);
});

When('I change the setting for {string} to a different option', async ({ page, shContext }, labelText: string) => {
    const activePage = shContext.currentPage || page;
    const label = getSubTitleLabel(activePage, labelText);
    await label.scrollIntoViewIfNeeded();

    const selectContainer = activePage.locator('xpath=.//*[contains(@class, "sub-title")]').filter({ hasText: new RegExp(`^\\s*${labelText}\\s*$`, 'i') }).locator('xpath=./following::div[contains(@class, "ant-select-selector")][1]').first();
    if (await selectContainer.count() > 0) {
        await selectContainer.click({ force: true });
        await activePage.waitForTimeout(500);
        
        // Pick an option that doesn't have ant-select-item-option-selected
        const option = activePage.locator('.ant-select-item-option:not(.ant-select-item-option-selected)').filter({ visible: true }).first();
        const text = await option.innerText();
        
        if (!shContext.dynamicChanges) shContext.dynamicChanges = {};
        shContext.dynamicChanges[labelText] = text.trim();
        
        await option.scrollIntoViewIfNeeded();
        await option.click({ force: true });
        await activePage.waitForTimeout(500);
        return;
    }

    const inputItem = activePage.locator('xpath=.//*[contains(@class, "sub-title")]').filter({ hasText: new RegExp(`^\\s*${labelText}\\s*$`, 'i') }).locator('xpath=./following::input[contains(@class, "ant-input-number-input")][1]').first();
    if (await inputItem.count() > 0) {
        const currentVal = parseInt(await inputItem.inputValue() || "0");
        const newVal = currentVal + 1;
        
        if (!shContext.dynamicChanges) shContext.dynamicChanges = {};
        shContext.dynamicChanges[labelText] = newVal.toString();
        
        await inputItem.fill(newVal.toString());
        await inputItem.press('Enter');
        return;
    }

    throw new Error(`Could not find an element corresponding to label: ${labelText}`);
});

When('I restore the saved value for {string}', async ({ page, shContext }, labelText: string) => {
    const savedValue = shContext.savedClubSettings?.[labelText];
    if (!savedValue) {
        throw new Error(`No saved value found for ${labelText}`);
    }
    const cleanValue = savedValue.trim();
    
    const activePage = shContext.currentPage || page;
    const label = getSubTitleLabel(activePage, labelText);
    await label.scrollIntoViewIfNeeded();

    const selectContainer = activePage.locator('xpath=.//*[contains(@class, "sub-title")]').filter({ hasText: new RegExp(`^\\s*${labelText}\\s*$`, 'i') }).locator('xpath=./following::div[contains(@class, "ant-select-selector")][1]').first();
    if (await selectContainer.count() > 0) {
        await selectContainer.click({ force: true });
        await activePage.waitForTimeout(500);
        const option = activePage.locator(`.ant-select-item-option[title*="${cleanValue}"], .ant-select-item-option:has-text("${cleanValue}")`).filter({ visible: true }).first();
        await option.scrollIntoViewIfNeeded();
        await option.click({ force: true });
        await activePage.waitForTimeout(500);
        return;
    }

    const inputItem = activePage.locator('xpath=.//*[contains(@class, "sub-title")]').filter({ hasText: new RegExp(`^\\s*${labelText}\\s*$`, 'i') }).locator('xpath=./following::input[contains(@class, "ant-input-number-input")][1]').first();
    if (await inputItem.count() > 0) {
        await inputItem.fill(cleanValue);
        await inputItem.press('Enter');
        return;
    }
});

Then('the {string} setting should be {string}', async ({ page, shContext }, labelText: string, expectedValue: string) => {
    const activePage = shContext.currentPage || page;
    const label = getSubTitleLabel(activePage, labelText);
    await label.scrollIntoViewIfNeeded();

    let actualValue = '';
    const selectItem = activePage.locator('xpath=.//*[contains(@class, "sub-title")]').filter({ hasText: new RegExp(`^\\s*${labelText}\\s*$`, 'i') }).locator('xpath=./following::div[contains(@class, "ant-select-selector")][1]//span[@class="ant-select-selection-item"]').first();
    if (await selectItem.count() > 0) {
        actualValue = await selectItem.innerText();
    } else {
        const inputItem = activePage.locator('xpath=.//*[contains(@class, "sub-title")]').filter({ hasText: new RegExp(`^\\s*${labelText}\\s*$`, 'i') }).locator('xpath=./following::input[contains(@class, "ant-input-number-input")][1]').first();
        if (await inputItem.count() > 0) {
            actualValue = await inputItem.inputValue();
        }
    }
    
    expect(actualValue.trim()).toBe(expectedValue.trim());
});

Then('the {string} setting should be the changed option', async ({ page, shContext }, labelText: string) => {
    const expectedValue = shContext.dynamicChanges?.[labelText];
    if (!expectedValue) throw new Error(`No dynamically changed value recorded for ${labelText}`);
    
    const activePage = shContext.currentPage || page;
    const label = getSubTitleLabel(activePage, labelText);
    await label.scrollIntoViewIfNeeded();

    let actualValue = '';
    const selectItem = activePage.locator('xpath=.//*[contains(@class, "sub-title")]').filter({ hasText: new RegExp(`^\\s*${labelText}\\s*$`, 'i') }).locator('xpath=./following::div[contains(@class, "ant-select-selector")][1]//span[@class="ant-select-selection-item"]').first();
    if (await selectItem.count() > 0) {
        actualValue = await selectItem.innerText();
    } else {
        const inputItem = activePage.locator('xpath=.//*[contains(@class, "sub-title")]').filter({ hasText: new RegExp(`^\\s*${labelText}\\s*$`, 'i') }).locator('xpath=./following::input[contains(@class, "ant-input-number-input")][1]').first();
        if (await inputItem.count() > 0) {
            actualValue = await inputItem.inputValue();
        }
    }
    
    // Normalize newlines and spaces to be safe
    const normalizeString = (str: string) => str.replace(/\n/g, ' ').replace(/\s+/g, ' ').trim();
    expect(normalizeString(actualValue)).toBe(normalizeString(expectedValue));
});

When('I click the {string} button in Club Settings', async ({ page, shContext }, buttonText: string) => {
    const activePage = shContext.currentPage || page;
    const btn = activePage.locator('button').filter({ hasText: new RegExp(`^${buttonText}$`, 'i') }).first();
    await btn.scrollIntoViewIfNeeded();
    await btn.click({ force: true });
    await activePage.waitForLoadState('domcontentloaded');
    await activePage.waitForTimeout(1500); // Wait for the backend config save to complete
});

// =============================================================================
// CLUB PROPOSALS
// =============================================================================

When('I select {string} as the voting type', async ({ page, shContext }, votingType: string) => {
    await getProposalsPage(page, shContext).selectVotingType(votingType);
});

When('I fill in the club proposal title and description', async ({ page, shContext }) => {
    const proposalsPage = getProposalsPage(page, shContext);

    const now = new Date();
    const timestamp = `${now.getMonth() + 1}${now.getDate()} ${now.getHours()}${String(now.getMinutes()).padStart(2, '0')}`;
    const question = `What should we do? ${timestamp}`.substring(0, 80);
    const description = 'Automated test proposal for multiple options voting.';

    await proposalsPage.fillProposalContent(question, description);
    shContext.createdIdeaTitle = question;
});

When('I add {int} options with images to the club proposal', async ({ page, shContext }, count: number) => {
    const proposalsPage = getProposalsPage(page, shContext);

    const options = Array.from({ length: count }, (_, i) => ({
        text: `Option ${i + 1}`,
        imagePath: TEST_IMAGE_PATH,
    }));

    await proposalsPage.addOptions(options);
});

When('I set the club proposal voting duration to {int} minutes', async ({ shContext }, minutes: number) => {
    shContext.currentIdea = { ...(shContext.currentIdea || {}), votingStageDuration: `${minutes} Minutes` } as any;
});

When('I set the club proposal scheduled time to {int} minutes from now', async ({ page, shContext }, offsetMinutes: number) => {
    const proposalsPage = getProposalsPage(page, shContext);
    const durationMinutes = (shContext.currentIdea as any)?.votingStageDuration
        ? parseInt((shContext.currentIdea as any).votingStageDuration)
        : 5;
    await proposalsPage.setVotingStartTime(offsetMinutes);
    await proposalsPage.setVotingEndTime(offsetMinutes, durationMinutes);
});

When('I submit the club proposal', async ({ page, shContext }) => {
    await getProposalsPage(page, shContext).publish();
});

Then('the club proposal should appear with a scheduled indicator', async ({ page, shContext }) => {
    await getProposalsPage(page, shContext).verifyScheduledIndicator(shContext.createdIdeaTitle || '');
});

Then('the celery task should be scheduled for the club proposal', async ({ page, shContext }) => {
    await getProposalsPage(page, shContext).verifyCeleryTaskScheduled();
});

// =============================================================================
// MANAGE CREDITS (J12-TC03)
// =============================================================================

const getManageCreditsCard = (page: any, shContext: any) =>
    new ManageCreditsCard(shContext.currentPage || page);

When('I search and select member {string} in the member credits search', async ({ page, shContext }, accountId: string) => {
    const { email } = getTestAccount(accountId);
    await getManageCreditsCard(page, shContext).searchAndSelectMember(email);
});

When('I click the {string} credit action', async ({ page, shContext }, actionLabel: string) => {
    await getManageCreditsCard(page, shContext).clickCreditAction(actionLabel);
});

When('I enter participation credit amount {string}', async ({ page, shContext }, amount: string) => {
    await getManageCreditsCard(page, shContext).enterCreditAmount(amount);
});

When('I enter credit action reason {string}', async ({ page, shContext }, reason: string) => {
    await getManageCreditsCard(page, shContext).enterReason(reason);
});

When('I submit the credit action', async ({ page, shContext }) => {
    await getManageCreditsCard(page, shContext).clickSubmit();
});

Given('I generate random credit amounts for add and remove', async ({ shContext }) => {
    // addAmount range: 15–30, removeAmount range: 5–10
    // addAmount is always greater than removeAmount so the member always has
    // sufficient credits to deduct, preventing false failures on low-balance accounts
    (shContext as any).addCreditAmount = Math.floor(Math.random() * 16) + 15;   // 15–30
    (shContext as any).removeCreditAmount = Math.floor(Math.random() * 6) + 5;  // 5–10
    console.log(`Generated credit amounts — add: ${(shContext as any).addCreditAmount}, remove: ${(shContext as any).removeCreditAmount}`);
});

When('I enter the generated add credit amount', async ({ page, shContext }) => {
    const amount = (shContext as any).addCreditAmount;
    if (!amount) throw new Error('addCreditAmount not set — run "I generate random credit amounts for add and remove" first');
    await getManageCreditsCard(page, shContext).enterCreditAmount(amount.toString());
});

When('I enter the generated remove credit amount', async ({ page, shContext }) => {
    const amount = (shContext as any).removeCreditAmount;
    if (!amount) throw new Error('removeCreditAmount not set — run "I generate random credit amounts for add and remove" first');
    await getManageCreditsCard(page, shContext).enterCreditAmount(amount.toString());
});

let lastApiResponseStatus: number;

When('I attempt to patch club config for UUID {string}', async ({ shContext, page }, uuid: string) => {
    const activePage = shContext.currentPage || page;
    const response = await activePage.request.patch(`https://stg.sport-heist-admin.thedigitalba.com.au/api/club-config/${uuid}/`, {
        data: {
            thresholds: { target_percentage_like: 0.05 }
        }
    });
    lastApiResponseStatus = response.status();
    console.log(`Patch attempt for UUID ${uuid} returned status ${lastApiResponseStatus}`);
});

Then('the API response status should indicate forbidden access', async () => {
    // Depending on backend implementation, it could be 403 Forbidden or 404 Not Found for cross-club.
    expect([403, 404, 401]).toContain(lastApiResponseStatus);
});
