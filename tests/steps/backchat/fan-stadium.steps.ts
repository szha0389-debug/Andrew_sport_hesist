import { Given, When, Then } from '../../fixtures';
import { expect } from '@playwright/test';
import { FanStadiumPage } from '../../pages/backchat/FanStadiumPage';

When('I send a message {string} to Fan Stadium', async ({ page, shContext }, message: string) => {
    const activePage = shContext.currentPage || page;
    const fanStadiumPage = new FanStadiumPage(activePage);

    // Store message for verification
    const uniqueMessage = message === "" ? "" : `${message} ${Date.now()}`;
    if (message !== "") {
        shContext.sentMessages = shContext.sentMessages || [];
        shContext.sentMessages.push(uniqueMessage);
    }
    shContext.lastSentMessage = uniqueMessage;

    await fanStadiumPage.sendTextMessage(uniqueMessage);
});

Then('I should see {string} at the end of the stream', async ({ page, shContext }, message: string) => {
    const activePage = shContext.currentPage || page;
    const fanStadiumPage = new FanStadiumPage(activePage);

    // If we used a unique message in the When step, check for that
    const actualMessage = shContext.lastSentMessage || message;

    // Wait for the message to appear
    await expect(fanStadiumPage.lastMessage, `Last message should be visible in the Fan Stadium stream`).toBeVisible({ timeout: 15000 });

    // Check if the last message contains the expected text
    await expect(fanStadiumPage.lastMessage, `Last message in Fan Stadium should contain text "${actualMessage}"`).toContainText(actualMessage);
});

Then('I should see {string} in the Fan Stadium stream', async ({ page, shContext }, message: string) => {
    const activePage = shContext.currentPage || page;
    const fanStadiumPage = new FanStadiumPage(activePage);

    const actualMessage = shContext.lastSentMessage || message;

    const messageLocator = await fanStadiumPage.getMessageByText(actualMessage);
    await expect(messageLocator.last(), `Message "${actualMessage}" should be visible in the Fan Stadium stream`).toBeVisible({ timeout: 15000 });
});

Then('I should not see {string} at the end of the stream', async ({ page, shContext }, message: string) => {
    const activePage = shContext.currentPage || page;
    const fanStadiumPage = new FanStadiumPage(activePage);

    // For empty post check, we expect the last message NOT to be empty
    // OR if we sent a specific string that should fail, it shouldn't be the last message
    const actualMessage = shContext.lastSentMessage || message;

    // Check that the last message does NOT contain the message
    // If message is "", we check that lastMessage text is not empty
    if (actualMessage === "") {
        const lastMsgText = await fanStadiumPage.lastMessage.innerText();
        expect(lastMsgText.trim(), 'Last message should not be empty when sending an invalid/empty post').not.toBe("");
    } else {
        await expect(fanStadiumPage.lastMessage, `Last message should NOT contain "${actualMessage}"`).not.toContainText(actualMessage);
    }
});

When('I double-click to send a message {string} to Fan Stadium', async ({ page, shContext }, message: string) => {
    const activePage = shContext.currentPage || page;
    const fanStadiumPage = new FanStadiumPage(activePage);

    const uniqueMessage = `${message} ${Date.now()}`;
    shContext.lastSentMessage = uniqueMessage;

    await fanStadiumPage.sendTextMessageWithDoubleClick(uniqueMessage);
});

Then('I should see {string} only once in the Fan Stadium stream', async ({ page, shContext }, message: string) => {
    const activePage = shContext.currentPage || page;
    const fanStadiumPage = new FanStadiumPage(activePage);

    const actualMessage = shContext.lastSentMessage || message;

    // Wait for the message to appear first
    const messageLocator = await fanStadiumPage.getMessageByText(actualMessage);
    await expect(messageLocator.first(), `Message "${actualMessage}" should be visible`).toBeVisible({ timeout: 15000 });

    // Verify count is exactly 1
    const count = await messageLocator.count();
    expect(count, `Message "${actualMessage}" should only appear once in the stream, but found ${count}`).toBe(1);
});

Then('I should see the following messages in chronological order:', async ({ page, shContext }, dataTable) => {
    const activePage = shContext.currentPage || page;
    const fanStadiumPage = new FanStadiumPage(activePage);

    const rows = dataTable.hashes();
    const sentMessages = shContext.sentMessages || [];

    // Map feature file messages to real sent messages (with timestamps)
    // We must track used indices to avoid picking the same message twice when prefixes are shared
    const messagesToVerify: string[] = [];
    const usedSentIndices = new Set<number>();
    await activePage.waitForTimeout(15000);

    rows.forEach((row: any) => {
        const foundIndex = sentMessages.findIndex((m, idx) =>
            !usedSentIndices.has(idx) && m.startsWith(row.message)
        );

        if (foundIndex !== -1) {
            messagesToVerify.push(sentMessages[foundIndex]);
            usedSentIndices.add(foundIndex);
        } else {
            messagesToVerify.push(row.message);
        }
    });

    // Wait for all messages to arrive and render before checking order
    for (const msg of messagesToVerify) {
        await expect(activePage.locator(`text=${msg}`).first(), `Message "${msg}" should finish loading in the stream`).toBeVisible({ timeout: 15000 });
    }

    // Wait for the last message to be visible as a proxy for all messages being loaded
    await expect(fanStadiumPage.lastMessage, 'Last message in Fan Stadium should be visible').toBeVisible({ timeout: 15000 });

    // Get all message texts from the stream
    const allMessagesText = await fanStadiumPage.messageList.allInnerTexts();

    // Verify each message exists and their relative order
    let lastFoundIndex = -1;
    for (const msg of messagesToVerify) {
        const foundIndex = allMessagesText.findIndex((text, index) => index > lastFoundIndex && text.includes(msg));
        expect(foundIndex, `Message "${msg}" should appear after the previous message in chronological order`).toBeGreaterThan(lastFoundIndex);
        lastFoundIndex = foundIndex;
    }
});

When('I send a manager message {string} to Fan Stadium', async ({ page, shContext }, message: string) => {
    const activePage = shContext.currentPage || page;
    const fanStadiumPage = new FanStadiumPage(activePage);

    // Store message for verification (Managers don't need timestamps as they post once in this test, 
    // but consistency is good, user didn't specify so I'll keep it simple for now as it's a fixed text "Manager post")
    const uniqueMessage = message === "" ? "" : `${message} ${Date.now()}`;
    if (message !== "") {
        shContext.sentMessages = shContext.sentMessages || [];
        shContext.sentMessages.push(uniqueMessage);
    }
    shContext.lastSentMessage = uniqueMessage;

    await fanStadiumPage.sendManagerTextMessage(uniqueMessage);
});

When('I report the message {string} as {string}', async ({ page, shContext }, message: string, reason: string) => {
    const activePage = shContext.currentPage || page;
    const fanStadiumPage = new FanStadiumPage(activePage);

    // We might have a unique message sent in a previous step
    const actualMessage = shContext.sentMessages?.find(m => m.startsWith(message)) || message;

    await fanStadiumPage.reportMessage(actualMessage, reason);
});

Then('I should see the message removal placeholder for {string}', async ({ page, shContext }, message: string) => {
    const activePage = shContext.currentPage || page;
    const fanStadiumPage = new FanStadiumPage(activePage);

    await activePage.waitForTimeout(5000);
    const isVisible = await fanStadiumPage.isMessageRemovedPlaceholderVisible(message);
    expect(isVisible, `Removal placeholder for message "${message}" should be visible after report`).toBe(true);
});
