
import { Page, expect } from '@playwright/test';

/**
 * Accesses a Mailinator inbox and opens the latest email for the given address.
 * 
 * @param page Playwright Page object
 * @param email The full email address (e.g., user@mailinator.com)
 * @param timeout Optional timeout in milliseconds (default: 120000)
 */
export async function openLatestMailinatorEmail(page: Page, email: string, timeout: number = 120000, requireNow: boolean = true) {
    const inbox = email.split('@')[0];
    const mailinatorUrl = `https://www.mailinator.com/v4/public/inboxes.jsp?to=${inbox}`;

    await page.goto(mailinatorUrl);

    // Wait for email row to appear
    const emailRow = requireNow
        ? page.locator('tr.ng-scope', { hasText: 'just now' }).first()
        : page.locator('tr.ng-scope').first();

    try {
        await emailRow.waitFor({ state: 'visible', timeout });
    } catch (e) {
        throw new Error(`Email did not arrive at ${email} within ${timeout}ms`);
    }

    // Click the latest email
    await emailRow.click();
}

/**
 * Parses the 5 or 6-digit OTP code dynamically out of the active Mailinator email body.
 *
 * @param page Playwright Page object
 * @param email The target mailinator address
 * @param timeout Max polling duration for the email to arrive and render container
 */
export async function getOtpFromMailinatorEmail(page: Page, email: string, timeout: number = 60000): Promise<string> {
    await openLatestMailinatorEmail(page, email, timeout, true);
    
    const iframeLoc = page.frameLocator('iframe[name="html_msg_body"]');
    await iframeLoc.locator('body').waitFor({ state: 'visible', timeout: 15000 });
    
    const bodyText = await iframeLoc.locator('body').innerText();
    const otpMatch = bodyText.match(/\b\d{5,6}\b/);
    
    if (!otpMatch) {
        throw new Error(`Could not locate a 5-to-6-digit OTP payload inside the Mailinator message body. Content: ${bodyText}`);
    }
    
    return otpMatch[0];
}
