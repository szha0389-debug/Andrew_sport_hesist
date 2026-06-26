import { Page, Locator, expect } from '@playwright/test';

export class OnboardingPage {
    readonly page: Page;

    // Pathway Selection
    readonly becomeGuestButton: Locator;

    // Your Name fields
    readonly firstNameInput: Locator;
    readonly middleNameInput: Locator;
    readonly lastNameInput: Locator;
    readonly usernameInput: Locator;

    // Additional Details fields
    readonly mobileNumberInput: Locator;
    readonly dobInput: Locator;
    readonly genderDropdown: Locator;
    readonly addressDropdown: Locator;
    readonly countryDropdown: Locator;
    readonly provinceDropdown: Locator;

    // Club Selection dropdowns
    readonly sportDropdown: Locator;
    readonly jurisdictionalLevelDropdown: Locator;
    readonly leagueDropdown: Locator;
    readonly partnerClubDropdown: Locator;

    readonly continueButton: Locator;
    readonly backButton: Locator;

    constructor(page: Page) {
        this.page = page;

        // Pathway Selection
        this.becomeGuestButton = page.locator('button:has-text("Become a Guest")');

        // Your Name selectors - using label text to find associated inputs
        this.firstNameInput = page.locator('text=First name').locator('..').locator('input').first();
        this.middleNameInput = page.locator('text=Middle name').locator('..').locator('input').first();
        this.lastNameInput = page.locator('text=Last name').locator('..').locator('input').first();
        this.usernameInput = page.locator('text=Username').locator('..').locator('input').first();

        // Additional Details selectors
        this.mobileNumberInput = page.getByRole('textbox', { name: 'Mobile Number' }).first();
        this.dobInput = page.locator('text=Date of birth').locator('..').locator('input').first();
        this.genderDropdown = page.locator('text=Gender').locator('..').locator('select, .ant-select, [role="combobox"]').first();
        this.addressDropdown = page.locator('#address');
        this.countryDropdown = page.locator('text=Country').locator('..').locator('select, .ant-select, [role="combobox"]').first();
        this.provinceDropdown = page.locator('text=Province/State').locator('..').locator('select, .ant-select, [role="combobox"]').first();

        // Club Selection dropdowns
        this.sportDropdown = page.locator('#sport');
        this.jurisdictionalLevelDropdown = page.locator('#jurisdiction_level');
        this.leagueDropdown = page.locator('#league');
        this.partnerClubDropdown = page.locator('#club_uuid');

        this.continueButton = page.locator('button:has-text("Continue")');
        this.backButton = page.locator('button:has-text("Back")');
    }

    // Step 1: Choose Pathway
    async becomeGuest() {
        await expect(this.becomeGuestButton, 'Become a Guest button should be visible').toBeVisible({ timeout: 10000 });
        await this.becomeGuestButton.click();
        await expect(this.firstNameInput, 'First Name input should be visible after choosing pathway').toBeVisible({ timeout: 20000 });
    }

    // Step 2: Fill Your Name
    async fillYourName(firstName: string, middleName: string, lastName: string, username: string) {
        await this.firstNameInput.fill(firstName);
        if (middleName) {
            await this.middleNameInput.fill(middleName);
        }
        await this.lastNameInput.fill(lastName);
        await this.usernameInput.fill(username);
        await this.continueButton.click();
        await expect(this.mobileNumberInput, 'Mobile Number input should be visible after filling name').toBeVisible({ timeout: 20000 });
    }

    // Step 3: Fill Additional Details
    async fillAdditionalDetails(mobile: string, dob: string, gender: string, address: string, country: string, province: string) {
        await this.mobileNumberInput.click();
        await this.mobileNumberInput.fill(mobile);
        await this.mobileNumberInput.blur();
        await this.dobInput.fill(dob);

        // Select gender - use exact match to avoid "Male" matching "Female"
        await this.genderDropdown.click();
        await this.page.getByTitle(gender, { exact: true }).click();

        // Fill address as text input (not dropdown)
        await this.addressDropdown.fill(address);

        // Select country
        await this.countryDropdown.click();
        await this.page.locator(`.ant-select-item-option:has-text("${country}"), option:has-text("${country}")`).click();

        await this.provinceDropdown.click();
        await this.page.locator(`.ant-select-item-option:has-text("${province}"), option:has-text("${province}")`).click();

        await this.continueButton.click();
        await expect(this.sportDropdown, 'Sport dropdown should be visible after filling additional details').toBeVisible({ timeout: 20000 });
    }

    // Step 4: Select Club
    async selectClub(sport: string, level: string, league: string, club: string) {
        await this.sportDropdown.click();
        await this.page.locator(`.ant-select-item-option:has-text("${sport}")`).click();

        await this.jurisdictionalLevelDropdown.click();
        await this.page.locator(`.ant-select-item-option:has-text("${level}")`).click();

        await this.leagueDropdown.click();
        await this.page.locator(`.ant-select-item-option:has-text("${league}")`).click();

        await this.partnerClubDropdown.click();
        await this.page.locator(`.ant-select-item-option:has-text("${club}")`).click();

        await this.continueButton.click();
        await this.page.waitForLoadState('networkidle');

        await expect(this.page.getByText("Congratulations!"), 'Congratulations message should appear after club selection').toBeVisible({ timeout: 20000 });
        await this.continueButton.click(); // Second continue
        await this.page.waitForLoadState('networkidle');
    }

    // Complete full onboarding flow
    async completeFullOnboarding(
        firstName: string, middleName: string, lastName: string, username: string,
        mobile: string, dob: string, gender: string, address: string, country: string, province: string,
        sport: string, level: string, league: string, club: string
    ) {
        await this.becomeGuest();
        await this.fillYourName(firstName, middleName, lastName, username);
        await this.fillAdditionalDetails(mobile, dob, gender, address, country, province);
        await this.selectClub(sport, level, league, club);
    }
}
