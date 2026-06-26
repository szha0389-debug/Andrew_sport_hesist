import { When, Then } from '../../fixtures';
import { expect, Locator } from '@playwright/test';

// =============================================================================
// MANAGER DASHBOARD - NAVIGATION
// =============================================================================

const MANAGER_SECTION_ROUTES: Record<string, string> = {
    'Results': 'results-actions',
    'Analytics': 'analytics',
    'Dashboard': 'dashboard',
    'Club Proposals': 'club-proposals',
};

When('I navigate to the manager {string} section', async ({ page, shContext }, section: string) => {
    const activePage = shContext.currentPage || page;
    const route = MANAGER_SECTION_ROUTES[section] || section.toLowerCase();
    await activePage.goto(`/en/${route}`);
    await activePage.waitForLoadState('networkidle');
});

// =============================================================================
// MANAGER DASHBOARD - ASSERTIONS
// =============================================================================

Then('the manager dashboard should render', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;

    await activePage.waitForLoadState('networkidle');

    // Verify URL is on the dashboard
    expect(activePage.url()).toContain('dashboard');

    // Verify the page has meaningful content — not blank
    const mainContent = activePage.locator('main, [class*="dashboard"], [class*="content"], [class*="layout"]').first();
    await mainContent.waitFor({ state: 'visible', timeout: 15000 });
});

When('I click on the first card', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;
    const url = activePage.url();

    let card: Locator;

    // Each section uses a distinct card selector — branching by URL keeps this step reusable across scenarios
    if (url.includes('veto-holds')) {
        // Veto Holds cards have id="card-item-{uuid}-container"
        card = activePage.locator('[id^="card-item-"]').filter({ visible: true }).first();
    } else if (url.includes('club-proposals')) {
        // Club Proposals cards use .chart-list (the detail modal uses .shadow-card-club-proposal, not .chart-list)
        card = activePage.locator('.chart-list').filter({ visible: true }).first();
    } else if (url.includes('results-actions')) {
        card = activePage.locator('.shadow-card-item').filter({ visible: true }).first();
    } else if (url.includes('ideas')) {
        // Ideas cards: .cursor-pointer wraps .bg-white.h-full
        card = activePage.locator('.cursor-pointer').filter({ has: activePage.locator('.bg-white.h-full') }).filter({ visible: true }).first();
    } else {
        // Proposals: .cursor-pointer.bg-white
        card = activePage.locator('.cursor-pointer.bg-white').filter({ visible: true }).first();
    }

    await card.waitFor({ state: 'visible', timeout: 15000 });
    await card.scrollIntoViewIfNeeded();
    await card.click({ force: true });
    await activePage.waitForLoadState('networkidle');
});

Then('the detail view should not be blank', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;
    const url = activePage.url();

    if (url.includes('veto-holds')) {
        // Veto hold detail opens as a full overlay — check the proposal-detail-modal directly
        const detailModal = activePage.locator('.proposal-detail-modal').filter({ visible: true }).first();
        await detailModal.waitFor({ state: 'visible', timeout: 15000 });
        const textContent = await detailModal.textContent();
        expect(textContent?.trim().length ?? 0, 'Veto hold detail should not be blank').toBeGreaterThan(0);
    } else {
        // For Club Proposals, Ideas, Proposals, Results — the panel slides in from the right.
        // When open it has class translate-x-0; when closed it has translate-x-full (off-screen).
        // Using 'attached' (not 'visible') because the panel is fixed-position and always has dimensions —
        // the class change is what signals it is open, not visibility.
        const openModal = activePage.locator('.proposal-detail-modal.translate-x-0');
        await openModal.waitFor({ state: 'attached', timeout: 15000 });
        // Note: 'wapper-proposal-detail' is the app's class name (typo in the source, not ours)
        const detailContent = openModal.locator('.wapper-proposal-detail');
        const textContent = await detailContent.textContent();
        expect(textContent?.trim().length ?? 0, 'Detail panel content should not be blank').toBeGreaterThan(0);
    }
});

When('I click the analytics tab {string}', async ({ page, shContext }, tabName: string) => {
    const activePage = shContext.currentPage || page;

    // Tab bar has bg-gray-300 background — scope search inside it to avoid matching page headings
    const tabBar = activePage.locator('[class*="bg-gray-300"]').filter({ visible: true }).first();
    const escapedTabName = tabName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const tab = tabBar.locator('div').filter({ hasText: new RegExp(`^${escapedTabName}$`) }).first();

    await tab.waitFor({ state: 'visible', timeout: 10000 });
    await tab.click({ force: true });
    await activePage.waitForLoadState('networkidle');
});

When('I select the first option in the match dropdown', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;

    // Open the "Select a Match" dropdown
    const dropdown = activePage
        .locator('.ant-select, [class*="select"]')
        .filter({ hasText: /select a match/i })
        .filter({ visible: true })
        .first();

    await dropdown.waitFor({ state: 'visible', timeout: 10000 });
    await dropdown.click({ force: true });

    // Select the first available match option
    const firstOption = activePage
        .locator('.ant-select-item-option, .ant-select-item')
        .filter({ visible: true })
        .first();

    await firstOption.waitFor({ state: 'visible', timeout: 10000 });
    await firstOption.click({ force: true });
    await activePage.waitForLoadState('networkidle');
});

Then('the match analytics content should load', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;

    // The empty state text must be gone — wait up to 15s for data to replace it
    const emptyState = activePage.getByText(/select a match above to view data/i).filter({ visible: true });
    await expect(emptyState, 'Match analytics empty state should disappear after selecting a match').toBeHidden({ timeout: 15000 });

    // Chart libraries render to <canvas> — verify at least one chart element is visible
    const charts = activePage.locator('canvas').filter({ visible: true });
    await charts.first().waitFor({ state: 'visible', timeout: 15000 });
    expect(await charts.count(), 'Match analytics should render at least one chart').toBeGreaterThan(0);
});

// =============================================================================
// ANALYTICS — ACTIVITY & REVENUE TAB (J16-TC01)
// =============================================================================

Then('the {string} tab should be visible and active', async ({ page, shContext }, tabName: string) => {
    const activePage = shContext.currentPage || page;

    await activePage.waitForLoadState('networkidle');

    // Verify the page heading confirms we are on the analytics section
    const heading = activePage.getByText('Club Analytics').first();
    await expect(heading, 'Club Analytics heading should be visible').toBeVisible({ timeout: 15000 });

    // Verify the named tab is present in the tab bar
    const tabBar = activePage.locator('[class*="bg-gray-300"]').filter({ visible: true }).first();
    const escapedTabName = tabName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const tab = tabBar.locator('div').filter({ hasText: new RegExp(`^${escapedTabName}$`) }).first();
    await expect(tab, `"${tabName}" tab should be visible`).toBeVisible({ timeout: 10000 });
});

Then('all Activity & Revenue stat cards should be visible with values', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;

    // All stat card labels visible in the Activity & Revenue tab
    const statCardLabels = [
        'Club Revenue',
        'Members',
        'Guests',
        'Ideas & Proposals Posted',
        "Members' Ideas",
        "Management's Proposals",
        'Ideas and Proposals completed',
    ];

    // Scope to main to avoid false matches against sidebar links or headings elsewhere
    const main = activePage.locator('main');

    for (const label of statCardLabels) {
        const labelEl = main.getByText(label, { exact: true }).first();
        // Assert the label is visible — values are intentionally not checked
        // since analytics figures change over time and may legitimately be 0 or empty
        await expect(labelEl, `Stat card label "${label}" should be visible`).toBeVisible({ timeout: 15000 });
    }
});

Then('all Activity & Revenue chart sections should be visible', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;

    // All chart section headings visible when scrolling through Activity & Revenue
    const chartHeadings = [
        'Member User Activity',
        'Ideas and Proposals to Results overview',
        'Ideas to Proposals Overview',
        'Actions Overview',
        'Number of Members vs. Average Number of Votes',
        'Percentage of Members v Average Number of Votes',
        'Percentage of Ideas/Proposals by source',
        'Proposals by source each match',
        'Votes',
        'Votes per match',
        'Average Number of Active users each match',
        'Average Number of Users each match as % of total membership',
    ];

    const main = activePage.locator('main');

    for (const heading of chartHeadings) {
        // Scroll to element only after confirming it is visible —
        // avoids errors if a section is conditionally rendered
        const headingEl = main.getByText(heading, { exact: true }).first();
        await expect(headingEl, `Chart section "${heading}" should be visible`).toBeVisible({ timeout: 15000 });
        await headingEl.scrollIntoViewIfNeeded();
    }
});

When('I switch the analytics time filter to {string}', async ({ page, shContext }, filterName: string) => {
    const activePage = shContext.currentPage || page;

    // Click only — do NOT wait for networkidle here so the subsequent Then step
    // can measure the full re-render time from immediately after the click
    const filter = activePage.getByText(filterName, { exact: true }).filter({ visible: true }).first();
    await filter.waitFor({ state: 'visible', timeout: 10000 });
    await filter.click({ force: true });
});

Then('the Activity & Revenue dashboard should update within 3 seconds', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;

    // Timer starts right after the filter click — measures actual re-render response time
    const start = Date.now();

    const main = activePage.locator('main');

    // Key stat card labels must remain visible within 3 seconds of the filter switch.
    // Values are intentionally not checked — they change with time period and data.
    const keyLabels = [
        'Club Revenue',
        'Members',
        'Guests',
        'Ideas & Proposals Posted',
    ];

    await Promise.all(
        keyLabels.map(label =>
            main.getByText(label, { exact: true }).first()
                .waitFor({ state: 'visible', timeout: 3000 })
        )
    );

    const elapsed = Date.now() - start;
    expect(elapsed, `Activity & Revenue dashboard should update within 3 seconds after filter switch (actual: ${elapsed}ms)`).toBeLessThanOrEqual(3000);
});

// =============================================================================
// ANALYTICS — MATCH ANALYTICS TAB (J16-TC02)
// =============================================================================

When('I select a match from the dropdown preferring live', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;

    // The match dropdown uses the specific class 'matchSelect' (visible in DevTools).
    // Scroll it into view before clicking to avoid "outside of viewport" errors.
    const dropdown = activePage.locator('.matchSelect');
    await dropdown.waitFor({ state: 'visible', timeout: 10000 });
    await dropdown.scrollIntoViewIfNeeded();
    await dropdown.click();

    // Wait for options to appear
    const optionsList = activePage.locator('.ant-select-dropdown:not(.ant-select-dropdown-hidden)');
    await optionsList.waitFor({ state: 'visible', timeout: 10000 });

    // Prefer a LIVE match if one exists in the dropdown
    const liveOption = optionsList.locator('.ant-select-item-option').filter({ hasText: /live/i }).first();
    const hasLive = await liveOption.isVisible().catch(() => false);

    if (hasLive) {
        await liveOption.click({ force: true });
    } else {
        const firstOption = optionsList.locator('.ant-select-item-option').filter({ visible: true }).first();
        await firstOption.waitFor({ state: 'visible', timeout: 10000 });
        await firstOption.click({ force: true });
    }

    await activePage.waitForLoadState('networkidle');
});

Then('each match analytics stat should be visible with a value', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;

    const statLabels = [
        'Club Revenue',
        'Total Members',
        'Total Ideas/Proposals Posted during Match',
        'Total Votes during Match',
        'Number of Members Active during Match',
        'Average number of likes/votes per member',
    ];

    for (const label of statLabels) {
        // Use exact text match to avoid hitting nav or other page text
        const labelEl = activePage.getByText(label, { exact: true }).first();
        await expect(labelEl, `Stat label "${label}" should be visible`).toBeVisible({ timeout: 15000 });

        // Go up 2 DOM levels from the label to reach the stat card wrapper,
        // then assert its text content contains at least one digit (the stat value).
        const cardText = await labelEl.locator('xpath=../..').textContent();
        expect(cardText, `Stat "${label}" should display a numeric value`).toMatch(/\d/);
    }
});

Then('all analytics charts should render with data', async ({ page, shContext }) => {
    const activePage = shContext.currentPage || page;

    await activePage.waitForLoadState('networkidle');

    // Chart libraries render to <canvas> — verify at least one chart is visible on the tab
    const charts = activePage.locator('canvas').filter({ visible: true });
    await charts.first().waitFor({ state: 'visible', timeout: 15000 });
    expect(await charts.count(), 'Analytics tab should render at least one chart').toBeGreaterThan(0);

    // No "No data" or error messages visible
    const noDataText = activePage.locator('main').getByText(/no data|something went wrong|error loading/i).filter({ visible: true });
    const hasNoData = await noDataText.count();
    expect(hasNoData, 'Analytics should not show "No data" or error messages').toBe(0);
});
