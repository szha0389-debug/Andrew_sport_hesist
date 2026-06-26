import { Page, Locator, expect } from '@playwright/test';
import { BackchatPage } from './BackchatPage';

export class FanStadiumPage extends BackchatPage {
    readonly messageList: Locator;
    readonly lastMessage: Locator;
    readonly managerChatInput: Locator;
    readonly managerSendChatBtn: Locator;

    constructor(page: Page) {
        super(page);
        this.messageList = page.locator('div[message]');
        this.lastMessage = this.messageList.last();
        this.managerChatInput = page.locator('span input[placeholder*="comment" i]').first();
        // Use the specific SVG path provided by the user for the send button
        this.managerSendChatBtn = page.locator('button[type="submit"]').filter({ has: page.locator('svg path[d*="M10 14L21 3"]') }).first();
    }

    async getMessageByText(text: string): Promise<Locator> {
        return this.messageList.getByText(text, { exact: false });
    }

    async sendTextMessageWithDoubleClick(message: string) {
        if (await this.chatActionBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
            await this.chatActionBtn.click();
        }
        await this.chatInputTextArea.waitFor({ state: 'visible', timeout: 5000 });
        await this.chatInputTextArea.fill(message);
        await this.sendChatBtn.dblclick();
    }

    async sendManagerTextMessage(message: string) {
        if (await this.managerSendChatBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
            await this.managerSendChatBtn.click();
        }

        await this.managerChatInput.waitFor({ state: 'visible', timeout: 5000 });
        await this.managerChatInput.fill(message);
        await this.managerSendChatBtn.click();
    }

    async reportMessage(messageText: string, reason: string) {
        // Find the message container first
        const messageContainer = this.page.locator('.msg-box').filter({ has: this.page.locator(`div[message*="${messageText}"]`) }).last();
        
        // Hover to show actions if needed, though they seem to be in DOM
        await messageContainer.hover();
        
        // The report button is the second button in msg-actions
        const reportBtn = messageContainer.locator('.msg-actions button').nth(1);
        await reportBtn.waitFor({ state: 'visible', timeout: 5000 });
        await reportBtn.click();

        // Select the reason in the modal
        const reasonOption = this.page.getByText(reason, { exact: true });
        await reasonOption.waitFor({ state: 'visible', timeout: 5000 });
        await reasonOption.click();

        // Submit report
        const submitBtn = this.page.getByRole('button', { name: /Submit report/i });
        await submitBtn.click();

        // Wait for modal to close
        await expect(submitBtn).not.toBeVisible({ timeout: 10000 });
    }

    async isMessageRemovedPlaceholderVisible(messageText: string): Promise<boolean> {
        const placeholderText = "This comment was removed as it breached the Sports Heist public comment policy.";
        // The placeholder appears after the message was removed
        // According to HTML, it's a paragraph after the removed message div
        const placeholder = this.page.locator('p').filter({ hasText: placeholderText }).last();
        return await placeholder.isVisible({ timeout: 10000 });
    }
}
