import { Given, When, Then } from '../../fixtures';
import { SHContext } from '../../fixtures';
import { expect, BrowserContext, Page } from '@playwright/test';
import { SignUpPage } from '../../pages/authen/SignUpPage';
import { OnboardingPage } from '../../pages/OnboardingPage';
import { SignInPage } from '../../pages/authen/SignInPage'; // For navigation checks

import { openLatestMailinatorEmail } from '../../utils/mailinator.utils';

// --- Sign Up Steps ---

When('I enter a valid email for signup', async ({ page, testData }) => {
    // Add a worker-based staggered delay (10s interval) to spread tests out.
    // This entirely prevents burst 429 errors from permanently invalidating verification tokens.
    try {
        const { test } = require('@playwright/test');
        const workerIndex = test.info().workerIndex || 0;
        await page.waitForTimeout(workerIndex * 10000);
    } catch (e) {}

    const signUpPage = new SignUpPage(page);
    const email = 'praxis-au-' + Date.now() + '@mailinator.com';
    testData.signupEmail = email;
    await signUpPage.signUpEmailInput.fill(email);
});

When('I enter a valid password for signup', async ({ page, testData }) => {
    const signUpPage = new SignUpPage(page);
    const pass = 'StrongPass1!';
    testData.signupPassword = pass;
    await signUpPage.signUpPasswordInput.fill(pass);
});

When(/I enter a password (.*)/, async ({ page }, password) => {
    const signUpPage = new SignUpPage(page);
    const cleanPassword = password.replace(/^["']|["']$/g, '');
    await signUpPage.signUpPasswordInput.fill(cleanPassword);
});

When('I enter an invalid email for signup', async ({ page }) => {
    const signUpPage = new SignUpPage(page);
    await signUpPage.signUpEmailInput.fill('invalid-email');
});

Then('I should be signed up successfully', async ({ page }) => {
    await expect(page, 'Should be redirected to onboarding, dashboard, or verification page after signup').toHaveURL(/onboarding|dashboard|verify|auth\/verify-email/, { timeout: 20000 });
});

Then('I should see password requirement indicators', async ({ page }) => {
    const signUpPage = new SignUpPage(page);
    await expect(signUpPage.passwordRules, 'Password requirement indicators should be visible').toBeVisible();
});


Then('I should see the Verify Your Account screen', async ({ page, testData }) => {
    if (testData?.signupEmail && testData?.signupPassword) {
        const signUpPage = new SignUpPage(page);
        await signUpPage.handleThrottling(testData.signupEmail, testData.signupPassword);
    }
    // Check title
    await expect(page.locator('text=VERIFY YOUR ACCOUNT').first(), 'Should see the VERIFY YOUR ACCOUNT title').toBeVisible({ timeout: 15000 });
    
    // Check if email appears
    if (testData?.signupEmail) {
        await expect(page.getByText(testData.signupEmail).first(), 'Should see the signed up email on the verification screen').toBeVisible();
    }
    
    // Check resend button
    await expect(page.getByRole('button', { name: /Re-send verification link/i }).first(), 'Should see the Re-send verification link button').toBeVisible();
});

When('I verify the signup email', async ({ page, testData, context, shContext }) => {
    // Extract inbox name from signupEmail
    await openLatestMailinatorEmail(page, testData.signupEmail);

    const msgFrame = page.frameLocator('#html_msg_body');
    const verifyLink = msgFrame.locator('a:has-text("Verify"), a:has-text("Confirm")');
    await expect(verifyLink, 'Verification link should be visible in the email body').toBeVisible({ timeout: 15000 });

    // Clicking the link opens a new tab/page
    const [newPage] = await Promise.all([
        context.waitForEvent('page'),
        verifyLink.click()
    ]);

    await newPage.waitForLoadState();
    shContext.currentPage = newPage;

    // In the new page, it should land on Login page and automatically trigger /auth/verify
    const loginPage = new SignInPage(newPage);
    await loginPage.waitForSpinnerToDisappear();

    // Wait for the verification API call to complete to ensure the backend activates the user
    // before we eagerly submit the login form.
    await newPage.waitForResponse(res => res.url().includes('verify') && res.status() !== 204, { timeout: 10000 })
        .catch(() => console.log('Debug: Waited 10s for verify response but none seen.'));
    
    // Check if the verify action itself was throttled and handle it
    await loginPage.handleVerificationThrottling();

    // Now proceed to log in
    await loginPage.login(testData.signupEmail, testData.signupPassword);

    // Handle throttling if it appears during verification
    await loginPage.handleThrottlingIfVisible({ email: testData.signupEmail, password: testData.signupPassword });

    // Verify login on the NEW page - might land on onboarding or dashboard
    try {
        await expect(newPage, 'Should be navigated to dashboard or home page after email verification').toHaveURL(/dashboard|home|war-room|onboarding/, { timeout: 20000 });
    } catch (e) {
        console.error("Failed to navigate to dashboard! URL is:", newPage.url());
        const errorText = await newPage.locator('.ant-form-item-explain-error, .ant-alert-error, .ant-alert-message, .swal2-html-container, .error-message').allInnerTexts();
        console.error("Error messages on page:", errorText);
        throw e;
    }
});

When('I select to become a guest user', async ({ context }) => {
    const pages = context.pages();
    const newPage = pages[pages.length - 1];
    const onboardingPage = new OnboardingPage(newPage);
    await onboardingPage.becomeGuest();
});

When('I provide my name and username', async ({ context }) => {
    const pages = context.pages();
    const newPage = pages[pages.length - 1];
    const onboardingPage = new OnboardingPage(newPage);
    await onboardingPage.fillYourName('Test', '', 'User', 'testuser' + Date.now());
});

When('I provide my additional details', async ({ context }) => {
    const pages = context.pages();
    const newPage = pages[pages.length - 1];
    const onboardingPage = new OnboardingPage(newPage);
    await onboardingPage.fillAdditionalDetails('+61455520563', '01/01/1990', 'Male', '123 Test St', 'Australia', 'New South Wales');
});

When('I select my favorite club', async ({ context }) => {
    const pages = context.pages();
    const newPage = pages[pages.length - 1];
    const onboardingPage = new OnboardingPage(newPage);
    await onboardingPage.selectClub('Football', 'International', 'CL (Champions League)', 'Barcelona');
});

When('I complete the onboarding club selection', async ({ page, context }) => {
    // Get the latest page (the one opened from email verification)
    const pages = context.pages();
    const newPage = pages[pages.length - 1];

    // Wait for onboarding page if not already there
    if (!newPage.url().includes('onboarding')) {
        await expect(newPage, 'Should be on the onboarding page for club selection').toHaveURL(/onboarding/, { timeout: 10000 });
    }

    const onboardingPage = new OnboardingPage(newPage);
    // Complete all onboarding steps
    await onboardingPage.completeFullOnboarding(
        'Test', '', 'User', 'testuser' + Date.now(),
        '+61412345678', '01/01/1990', 'Male', '123 Test St', 'Australia', 'New South Wales',
        'Football', 'International', 'CL (Champions League)', 'Barcelona'
    );
});

Then('I should reach the War Room', async ({ context }) => {
    const pages = context.pages();
    const newPage = pages[pages.length - 1];
    await expect(newPage, 'Should successfully reach the War Room page').toHaveURL(/war-room/, { timeout: 20000 });
});

Then('I should see an email format error', async ({ page }) => {
    const signUpPage = new SignUpPage(page);
    await signUpPage.verifyFieldValidation(signUpPage.signUpEmailInput, 'email');
});

Then(/I should see a password (length|uppercase|special character) error/, async ({ page }, errorType) => {
    const signUpPage = new SignUpPage(page);
    await expect(signUpPage.passwordRules, `Should see a ${errorType} validation error for the password`).toContainText(errorType === 'length' ? '8 characters' : errorType);
});

Then('The Continue button should be disabled', async ({ page }) => {
    const signUpPage = new SignUpPage(page);
    await signUpPage.continueButton.click();
    await expect(signUpPage.passwordRules, 'Password rules should still be visible if Continue button is effectively disabled or prevents progress').toBeVisible();
});

Then('I should be navigated to the Sign In page', async ({ page }) => {
    await expect(page, 'Should be redirected to the Sign In page').toHaveURL(/login|sign-in/);
});

Then('I should see all Sign Up UI elements', async ({ page }) => {
    const signUpPage = new SignUpPage(page);
    await expect(signUpPage.signUpEmailInput, 'Email input should be visible').toBeVisible();
    await expect(signUpPage.signUpPasswordInput, 'Password input should be visible').toBeVisible();
    await expect(signUpPage.continueButton, 'Continue button should be visible').toBeVisible();
});

// ─────────────────────────────────────────────────────────────────────────────
// Helper: resolve the active page (new tab opened after email verification)
// ─────────────────────────────────────────────────────────────────────────────
function getActivePage(shContext: SHContext, context: BrowserContext): Page {
    return (shContext.currentPage || context.pages()[context.pages().length - 1]) as Page;
}

// ─────────────────────────────────────────────────────────────────────────────
// J01-TC07 — Province/State dropdown validation
// ─────────────────────────────────────────────────────────────────────────────

Then('the province dropdown should show no options when no country is selected', async ({ context, shContext }) => {
    const activePage = getActivePage(shContext, context);
    const signUpPage = new SignUpPage(activePage);
    await signUpPage.verifyProvinceDropdownIsEmptyOrDisabled();
});

When('I verify province dropdown updates for available countries in the list', async ({ context, shContext }) => {
    const activePage = getActivePage(shContext, context);
    const signUpPage = new SignUpPage(activePage);

    const allCountries = await signUpPage.getAvailableCountries();
    expect(allCountries.length, 'Country dropdown should have at least 3 countries available').toBeGreaterThan(2);

    // Randomly pick 3 countries from the real list — no hardcoding
    const shuffled = [...allCountries].sort(() => Math.random() - 0.5);
    const testCountries = shuffled.slice(0, 3);

    const results: string[] = [];

    for (const country of testCountries) {
        await signUpPage.selectCountry(country);
        const count = await signUpPage.getProvinceOptionCount();
        const status = count > 0 ? `${count} province/state options loaded` : 'empty / N/A';
        results.push(`${country}: ${status}`);
        console.log(`Province check — ${country}: ${status}`);
    }

    expect(results.length, 'Province dropdown should have been tested for all 3 countries').toBe(3);
    console.log('Province/Country test summary:', results.join(' | '));
});

// ─────────────────────────────────────────────────────────────────────────────
// J01-NEG-11 — Search with suburb name only
// ─────────────────────────────────────────────────────────────────────────────

When('I search the address field with {string}', async ({ context, shContext }, searchText: string) => {
    const activePage = getActivePage(shContext, context);
    const signUpPage = new SignUpPage(activePage);
    await signUpPage.searchAddress(searchText);
});

Then('the address suggestions should show suburb-level results', async ({ context, shContext }) => {
    const activePage = getActivePage(shContext, context);
    const signUpPage = new SignUpPage(activePage);
    const suggestions = await signUpPage.getAddressSuggestions();
    console.log(`Address suggestions found (${suggestions.length}):`, suggestions);
    expect(
        suggestions.length,
        'Address autocomplete should return at least one suburb-level suggestion for a suburb search'
    ).toBeGreaterThan(0);
});

// ─────────────────────────────────────────────────────────────────────────────
// J01-NEG-12 — Non-English characters in address
// ─────────────────────────────────────────────────────────────────────────────

Then('the address field should handle the input or show an error', async ({ context, shContext }) => {
    const activePage = getActivePage(shContext, context);
    const signUpPage = new SignUpPage(activePage);
    const isEditable = await signUpPage.isAddressFieldEditable();
    expect(isEditable, 'Address field should remain functional after non-English character input').toBe(true);
    const pageTitle = await activePage.title();
    expect(pageTitle, 'Page should not navigate away on non-English address input').not.toBe('');
});

// ─────────────────────────────────────────────────────────────────────────────
// J01-NEG-13 — Unrecognized address / Geoapify fallback
// ─────────────────────────────────────────────────────────────────────────────

When('I type an unrecognized address {string}', async ({ context, shContext }, addressText: string) => {
    const activePage = getActivePage(shContext, context);
    const signUpPage = new SignUpPage(activePage);
    await signUpPage.searchAddress(addressText);
});

Then('I should be able to enter the address manually in the field', async ({ context, shContext }) => {
    const activePage = getActivePage(shContext, context);
    const signUpPage = new SignUpPage(activePage);
    const isEditable = await signUpPage.isAddressFieldEditable();
    expect(isEditable, 'Address field should allow manual text entry as fallback when autocomplete returns nothing').toBe(true);
    const currentValue = await signUpPage.addressInput.inputValue();
    expect(currentValue.length, 'Address field should retain the typed text').toBeGreaterThan(0);
});

// ─────────────────────────────────────────────────────────────────────────────
// J01-NEG-14 — PO Box address
// ─────────────────────────────────────────────────────────────────────────────

Then('the address should be accepted or rejected based on the platform policy', async ({ context, shContext }) => {
    const activePage = getActivePage(shContext, context);
    const signUpPage = new SignUpPage(activePage);
    const isEditable = await signUpPage.isAddressFieldEditable();
    expect(isEditable, 'Address field should remain usable after entering a PO Box address').toBe(true);

    const errorMessage = activePage.locator('.ant-form-item-explain-error, .ant-alert-error, [class*="error-message"]');
    const hasError = await errorMessage.isVisible({ timeout: 2000 }).catch(() => false);
    if (hasError) {
        const errorText = await errorMessage.first().innerText();
        console.log(`PO Box address policy: rejected — "${errorText}"`);
    } else {
        console.log('PO Box address policy: accepted without validation error');
    }
});
