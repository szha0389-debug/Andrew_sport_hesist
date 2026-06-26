import { Given, When, Then } from '../../fixtures';
import { MatchPage } from '../../pages/match/MatchPage';
import { testAccounts } from '../../test-accounts';


When('I fill the match details with:', async ({ shContext }, dataTable) => {
    const matchPage = new MatchPage(shContext.currentPage!);
    const data = dataTable.rowsHash();

    // Default values if not specified
    const location = data.location || 'emi';
    const startOffset = parseInt(data.startOffset) || 2;
    const endOffset = parseInt(data.endOffset) || 3;

    // Since we always create matches for the current date, we will verify the match by 'Today' date strings
    // rather than hardcoding or trying to extract a dynamic opponent name.
    await matchPage.fillMatchDetails('', location, startOffset, endOffset);
});

Then('I should see the newly created match in the {string} list', async ({ shContext }, listType: string) => {
    const matchPage = new MatchPage(shContext.currentPage!);
    if (listType === 'Upcoming') {
        await matchPage.verifyMatchInUpcomingListByDate('Today');
    } else {
        throw new Error(`Unhandled listType: ${listType}`);
    }
});

Then('I verify it moves to {string} list within {int} minutes', async ({ shContext }, listType: string, minutes: number) => {
    const matchPage = new MatchPage(shContext.currentPage!);
    if (listType === 'Live') {
        await matchPage.verifyMatchMovesToLiveByDate(minutes * 60000);
    } else {
        throw new Error(`Unhandled listType: ${listType}`);
    }
});

Then('I should see the match in the {string} list with status {string}', async ({ shContext }, listType: string, status: string) => {
    const matchPage = new MatchPage(shContext.currentPage!);
    if (listType === 'Finished') {
        await matchPage.verifyMatchInFinishedListWithStatusByDate(status, 'Today');
    } else {
        throw new Error(`Unhandled listType: ${listType}`);
    }
});

When('I click the {string} button', async ({ shContext }, buttonName: string) => {
    const matchPage = new MatchPage(shContext.currentPage!);
    await matchPage.clickAddFinalScores();
});

Then('I should see a live match', async ({ shContext }) => {
    const matchPage = new MatchPage(shContext.currentPage!);
    await matchPage.verifyLiveMatchExists();
});

Then('I fill the score {string} and {string} and click Done', async ({ shContext }, score1: string, score2: string) => {
    const matchPage = new MatchPage(shContext.currentPage!);
    await matchPage.fillFinalScores(score1, score2);
});
