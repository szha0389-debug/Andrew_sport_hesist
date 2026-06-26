/// <reference types="node" />
import { test as base, createBdd } from 'playwright-bdd';
import { BrowserContext, APIRequestContext } from '@playwright/test';
import { TestAccount, IdeaTestData, getTestAccount } from './test-accounts';
import { AuthHelper } from './helpers/AuthHelper';

export type TestData = {
    signupEmail: string;
    signupPassword: string;
};

export interface UserClubsApiResponse {
    data: {
        results: Array<{
            club: { uuid: string; logo?: string; name: string; leagues?: any[] };
            default: boolean;
            user: { first_name: string; last_name: string; participation_credit: string };
            influence_status?: string;
            reputation_point: number | string;
        }>;
    };
}

export type ApiAuthState = {
    apiContext?: APIRequestContext;
    loginResponse?: {
        ok: boolean;
        status?: number;
        body?: any;
    };
    jwtToken?: string;
};

export type SHContext = {
    currentAccount?: TestAccount;
    currentIdea?: IdeaTestData;
    createdIdeaTitle?: string;
    proposalLogic?: string;
    proposalCategory?: string;
    proposalTitle?: string;
    proposalDescription?: string;
    apiLoginHistoryResponse?: any;
    currentPage?: any; // Page from switched context (for multi-account scenarios)
    initialCardCount?: number;
    resetLink?: string; // Hardcoded link for testing specific scenarios (e.g. expired/used token)
    apiAuth: ApiAuthState;
    apiUserClubsResponse?: UserClubsApiResponse;
    clubConfigResponse?: any;
    apiCreditTransactionsResponse?: any;
    apiUserChildResponse?: any;
    apiPaymentCardsResponse?: any;
    apiPaymentCardsList?: any;
    apiStripeConfirmResponse?: any;
    createdChildAccount?: any;
    initialCredits?: string;
    isAutoTopUpEnabled?: boolean;
    savedClubSettings?: Record<string, string>;
    dynamicChanges?: Record<string, string>;
    initialLockedCredit?: number;
    initialAvailableBalance?: number;
    openedProposalTitle?: string | null;
    lastCreatedRoomTopic?: string;
    lastSentMessage?: string;
    newTeam?: string;
    initialNotificationState?: boolean;
    sentMessages?: string[];
    capturedRoomsApiResponse?: any;
    lastSearchedTopic?: string;
    lastUsedCredentials?: { email: string; password: string };
    modifiedDescription?: string;
    currentTestPassword?: string;
    newGeneratedPassword?: string;
    /** J01-TC03: Club name used in guest login (for cleanup remove newly joined club). */
    guestLoginClubName?: string;
    /** RBS-526: Stores the manager's club proposal title before switching to the member account. */
    savedManagerProposalTitle?: string;
};

// EXTEND existing fixtures with multi-account support
export const test = base.extend<{
    testData: TestData;
    shContext: SHContext;
    // NEW - Multi-account fixtures
    contexts: Map<string, BrowserContext>;
    authHelper: AuthHelper;
    switchToAccount: (accountId: string) => Promise<any>;
}>({
    // Existing fixtures (unchanged)
    testData: [{ signupEmail: '', signupPassword: '' }, { option: true }],
    shContext: async ({ }, use) => {
        const context: SHContext = {
            currentAccount: undefined,
            currentIdea: undefined,
            createdIdeaTitle: undefined,
            currentPage: undefined,
            apiAuth: {
                apiContext: undefined,
                loginResponse: undefined,
                jwtToken: undefined,
            },
            apiUserClubsResponse: undefined,
            clubConfigResponse: undefined,
            initialCredits: undefined,
            isAutoTopUpEnabled: undefined,
            apiCreditTransactionsResponse: undefined
        };

        await use(context);

        // Ensure per-scenario API request context is always disposed.
        if (context.apiAuth.apiContext) {
            await context.apiAuth.apiContext.dispose();
            context.apiAuth.apiContext = undefined;
        }
    },

    // NEW - Context map to store multiple browser contexts
    contexts: async ({ }, use, testInfo) => {
        const contextMap = new Map<string, BrowserContext>();
        await use(contextMap);

        // Cleanup: close all contexts after test and attach videos
        for (const [accountId, context] of Array.from(contextMap.entries())) {
            // Get video path BEFORE closing if possible, but Playwright saves on close
            const video = context.pages()[0]?.video();

            await context.close();
            console.log(`🧹 Closed context for: ${accountId}`);

            // If a video was recorded, attach it to the report
            if (video) {
                const videoPath = await video.path().catch(() => null);
                if (videoPath) {
                    await testInfo.attach(`Video - Account: ${accountId}`, {
                        path: videoPath,
                        contentType: 'video/webm'
                    });
                    console.log(`📹 Attached video for: ${accountId}`);
                }
            }
        }
    },

    // NEW - AuthHelper instance
    authHelper: async ({ }, use) => {
        const helper = new AuthHelper();
        await use(helper);
    },

    // NEW - Helper function to switch to another account
    switchToAccount: async ({ browser, contexts, authHelper, shContext }, use, testInfo) => {
        const switchFn = async (accountId: string) => {
            const account = getTestAccount(accountId);

            // Check if context already exists
            if (contexts.has(accountId)) {
                console.log(`🔄 Switching to existing context: ${account.displayName}`);
                const context = contexts.get(accountId)!;
                const pages = context.pages();
                const page = pages.length > 0 ? pages[0] : await context.newPage();

                if (await authHelper.isRedirectedToLogin(page)) {
                    console.log(`⚠️  Session expired for ${account.displayName}, performing re-login...`);
                    await authHelper.performLogin(page, account);
                    await context.storageState({ path: authHelper.getStorageStatePath(accountId) });
                }

                shContext.currentAccount = account;
                shContext.currentPage = page; // Store for subsequent steps
                return { page, context };
            }

            // Create new context with storage state and ENABLE VIDEO
            console.log(`➕ Creating new context for: ${account.displayName}`);
            const videoDir = testInfo.outputPath('videos');
            const context = await authHelper.loginWithStorageState(browser, account, videoDir);
            contexts.set(accountId, context);

            const page = await context.newPage();

            // Verify if cached storage state is still valid
            // We need to navigate to a protected page first (like War Room or Dashboard)
            const baseURL = account.role === 'management' ? process.env.BASE_URL_STAGING_ADMIN : process.env.BASE_URL_STAGING;
            await page.goto(baseURL || '/');

            if (await authHelper.isRedirectedToLogin(page)) {
                console.log(`⚠️  Cached storage state invalid for ${account.displayName}, performing fresh login...`);
                await authHelper.performLogin(page, account);
                await context.storageState({ path: authHelper.getStorageStatePath(account.id) });
            }

            shContext.currentAccount = account;
            shContext.currentPage = page; // Store for subsequent steps

            return { page, context };
        };

        await use(switchFn);
    },
});

export const { Given, When, Then, After } = createBdd(test);
