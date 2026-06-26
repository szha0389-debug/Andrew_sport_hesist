import { Page, expect } from '@playwright/test';
import { BasePage } from '../BasePage';
export class MatchPage extends BasePage {
    constructor(page: Page) {
        super(page);
    }

    // --- Fan Portal Methods ---
    async navigateToFanMatches() {
        await this.page.click('.menu-content .nav-link:has-text("Matches"), a[href*="/matches"], div.nav-item:has-text("Matches")');
        await this.waitForSpinner();
    }

    async verifyMatchInUpcomingListByDate(datePrefix: string = 'Today') {
        const upcomingSection = this.page.locator(`text=Upcoming`).locator('xpath=ancestor::div[contains(@class, "border-violet-350")][1]');
        const locator = upcomingSection.locator(`text=/${datePrefix}/i`).first();
        await expect(locator, `Match for date prefix "${datePrefix}" should be visible in the Upcoming matches list`).toBeVisible({ timeout: 15000 });
    }

    async verifyMatchMovesToLiveByDate(timeoutMs: number = 180000) {
        // Wait up to timeoutMs for the match card to appear in Live section with "Live Now" label.
        // Page is reloaded on each iteration — the app may not push real-time status updates
        // reliably, so without this the loop would check the same stale DOM every iteration.
        const locator = this.page.locator(`text=LIVE`).locator('..').locator(`text=Live Now`).first();
        const interval = 15000;
        const endTime = Date.now() + timeoutMs;

        console.log(`🕒 Polling for match to move to LIVE section (up to ${timeoutMs / 1000}s)...`);
        while (Date.now() < endTime) {
            if (await locator.isVisible()) break;
            console.log(`...still waiting for match to go live (${Math.round((endTime - Date.now()) / 1000)}s left)`);
            await this.page.waitForTimeout(interval);
            await this.page.reload();
            await this.page.waitForLoadState('networkidle');
        }
        await expect(locator, `Match should move to LIVE section with "Live Now" label within ${timeoutMs / 1000}s`).toBeVisible({ timeout: 5000 });
    }

    async verifyMatchInFinishedListWithStatusByDate(status: string, datePrefix: string = 'Today') {
        const finishedSection = this.page.locator(`text=Finished`).locator('xpath=ancestor::div[contains(@class, "border-violet-350")][1]');
        const matchCard = finishedSection.locator(`text=/${datePrefix}/i`).first().locator('xpath=ancestor::div[contains(@class, "rounded-[13px]")]').first();

        await expect(matchCard, `Match card for date prefix "${datePrefix}" should be visible in Finished list`).toBeVisible({ timeout: 15000 });

        // Ensure status text exists on this card
        if (status) {
            await expect(matchCard.locator(`text=/${status}/i`).first(), `Match card should display status "${status}"`).toBeVisible();
        }
    }

    async verifyLiveMatchExists() {
        const liveNowBadge = this.page.getByText('LIVE NOW').first();
        await expect(liveNowBadge, 'A live match with "LIVE NOW" badge should be visible on the Matches page').toBeVisible({ timeout: 15000 });
    }

    // --- Manager Portal Methods ---
    async navigateToManagerMatches() {
        await this.page.click('a[href*="/matches"]');
        await this.waitForSpinner();
    }

    async clickCreateMatch() {
        await this.page.click('button:has-text("Create Match"), a:has-text("Create Match")');
        // Wait for drawer to appear
        await expect(this.page.locator('.drawer-match, .ant-drawer-content'), 'Create Match drawer should be visible').toBeVisible();
        await expect(this.page.locator('text=NEW MATCH'), 'Drawer title "NEW MATCH" should be visible').toBeVisible();
        await this.waitForSpinner();
    }

    async fillMatchDetails(opponentName: string, locationStr: string, startOffsetMin: number, endOffsetMin: number) {
        // 1. Match Date: Select current date
        await this.page.locator('#match_date').click();
        await this.page.locator('.ant-picker-cell-today').click();

        // 2. Select Team
        await this.page.locator('.ant-select.select_prize').nth(1).click(); // club_opponent
        // The dropdown list that is presently open and visible
        const activeDropdownOption = this.page.locator('.ant-select-dropdown:not(.ant-select-dropdown-hidden)')
            .locator('.ant-select-item-option-content').first();
        await activeDropdownOption.click();

        // 3. Location
        await this.page.locator('.select_location_root input').fill(locationStr);
        await this.page.waitForTimeout(1500); // wait for options
        await this.page.locator('.ant-select-dropdown:not(.ant-select-dropdown-hidden)')
            .locator('.ant-select-item-option-content').first().click();

        // 4. Start Time
        const startDrop = this.page.locator('.dropdown_select_time_input_main').nth(0);
        await startDrop.click();
        await this.page.waitForTimeout(500); // Wait for Start Time form animation

        const startMatchTime = new Date();
        startMatchTime.setMinutes(startMatchTime.getMinutes() + startOffsetMin);

        let startHourNum = startMatchTime.getHours();
        const startAmPm = startHourNum >= 12 ? 'PM' : 'AM';
        startHourNum = startHourNum % 12 || 12;
        const startHour = String(startHourNum).padStart(2, '0');
        const startMinute = String(startMatchTime.getMinutes()).padStart(2, '0');

        const activeTimeForm1 = this.page.locator('.dropdown_select_time_form').filter({ visible: true }).first();
        await activeTimeForm1.locator('#hours').fill(startHour);
        await activeTimeForm1.locator('#minute').fill(startMinute);
        await activeTimeForm1.locator(`.dropdown_select_time_ampm_item:has-text("${startAmPm}")`).click();
        await activeTimeForm1.locator('button.dropdown_select_time_action').click(); // Set time
        await this.page.waitForTimeout(500); // Wait for Start Time form to close

        // 5. End Time
        const endDrop = this.page.locator('.dropdown_select_time_input_main').nth(1);
        await endDrop.click();
        await this.page.waitForTimeout(500); // Wait for End Time form animation

        const endMatchTime = new Date();
        endMatchTime.setMinutes(endMatchTime.getMinutes() + endOffsetMin);

        let endHourNum = endMatchTime.getHours();
        const endAmPm = endHourNum >= 12 ? 'PM' : 'AM';
        endHourNum = endHourNum % 12 || 12;
        const endHour = String(endHourNum).padStart(2, '0');
        const endMinute = String(endMatchTime.getMinutes()).padStart(2, '0');

        const activeTimeForm2 = this.page.locator('.dropdown_select_time_form').filter({ visible: true }).first(); // use first() safely now since old one is closed
        await activeTimeForm2.locator('#hours').fill(endHour);
        await activeTimeForm2.locator('#minute').fill(endMinute);
        await activeTimeForm2.locator(`.dropdown_select_time_ampm_item:has-text("${endAmPm}")`).click();
        await activeTimeForm2.locator('button.dropdown_select_time_action').click(); // Set time

        // 6. Member of match prize
        await this.page.getByText('member of match prize', { exact: true }).locator('xpath=..').locator('.ant-select').click();
        await this.page.locator('.prize_option').filter({ visible: true }).first().click();

        // 7. Member of week start date (current date)
        await this.page.locator('text=/member of weeks? start date/i').locator('xpath=..').locator('.ant-picker-input input').click();
        await this.page.locator('.ant-picker-cell-today').last().click();
        await this.page.locator('.footer_date_picker_btn_submit').filter({ visible: true }).first().click();

        // 8. Member of week end date (+7 days)
        const weekEndDateContainer = this.page.locator('text=/member of weeks? end date/i').locator('xpath=..');
        await weekEndDateContainer.locator('.ant-picker-input input').click();
        await this.page.waitForTimeout(500); // Wait for the date popup to render

        const endWeekDate = new Date();
        endWeekDate.setDate(endWeekDate.getDate() + 7);
        const yyyy = endWeekDate.getFullYear();
        const mm = String(endWeekDate.getMonth() + 1).padStart(2, '0');
        const dd = String(endWeekDate.getDate()).padStart(2, '0');
        const endWeek = `${yyyy}-${mm}-${dd}`;

        // Native interaction: Click the cell with matching date title and hit Set
        await this.page.locator(`.ant-picker-cell[title="${endWeek}"]`).filter({ visible: true }).first().click();
        await this.page.locator('.footer_date_picker_btn_submit').filter({ visible: true }).first().click();

        // 9. Member of week prize
        await this.page.locator('text=/member of weeks? prize/i').locator('xpath=..').locator('.ant-select').click();
        await this.page.locator('.prize_option').filter({ visible: true }).first().click();

        // 10. Click Create match
        await this.page.click('button:has-text("CREATE MATCH")');
        await this.waitForSpinner();
        await expect(this.page.locator('.drawer-match'), 'Create Match drawer should be hidden after submission').toBeHidden({ timeout: 15000 });
    }

    async clickAddFinalScores() {
        // Just pick the top match's add final scores button assuming it corresponds to our freshly completed live match
        const btn = this.page.locator('.card_match_add_final').first();
        await btn.waitFor({ state: 'visible' });
        await btn.click();
    }

    async fillFinalScores(score1: string, score2: string) {
        await expect(this.page.locator('.modal_final_score_form'), 'Final Score modal should be visible').toBeVisible();
        await this.page.locator('#club_score').fill(score1);
        await this.page.locator('#club_opponent_score').fill(score2);
        await this.page.locator('button.modal_final_score_btn').click();
        await expect(this.page.locator('.modal_final_score_form'), 'Final Score modal should be hidden after submission').toBeHidden();
        await this.waitForSpinner();
    }
}
