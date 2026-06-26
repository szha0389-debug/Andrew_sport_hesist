/**
 * Test Accounts Data
 * Central repository for test accounts used in automation
 * Usage: getTestAccount('test001')
 * 
 * Note: Balance is auto-charged before each test, so we don't track it here
 */

export interface TestAccount {
    id: string;
    email: string;
    password: string;
    role: 'fan' | 'management' | 'sponsor';
    displayName: string;
    username?: string;
    firstName?: string;
    lastName?: string;
    clubName?: string; // For reference only, not used in automation
}

export const testAccounts: Record<string, TestAccount> = {
    // Fan Accounts
    barcelonaFan_001: {
        id: 'test001',
        email: 'uyen+001@praxis-au.com',
        password: 'Abcd1234!',
        role: 'fan',
        displayName: 'Account 001',
        username: 'account_001',
        clubName: 'Barcelona'
    },

    barcelonaFan_002: {
        id: 'test002',
        email: 'uyen@praxis-au.com',
        password: 'Abcd1234!',
        role: 'fan',
        displayName: 'amelia',
        firstName: 'Amelia',
        lastName: 'Huynh',
        clubName: 'Barcelona'
    },

    barcelonaFan_003: {
        id: 'test003',
        email: 'necodo8471@icousd.com',
        password: 'Duc2082001@',
        role: 'fan',
        displayName: 'duc nguyen van',
        clubName: 'Barcelona'
    },

    barcelonaFan_007: {
        id: 'test007',
        email: 'cuong+1@praxis-au.com',
        password: 'Praxis@2026',
        role: 'fan',
        displayName: 'Cuong Cuong',
        clubName: 'Barcelona'
    },

    //not verified user
    barcelonaFan_004: {
        id: 'test004',
        email: 'uyen+006@praxis-au.com',
        password: 'Abcd1234!',
        role: 'fan',
        displayName: 'Account 003',
        clubName: 'Barcelona'
    },

    barcelonaFan_005: {
        id: 'test005',
        email: 'uyen+004@praxis-au.com',
        password: 'Abcd1234!',
        role: 'fan',
        displayName: 'Account 004',
        clubName: 'Barcelona'
    },

    //poor user (guest / unverified - shows "become a member" on New Idea)
    barcelonaFan_006: {
        id: 'test006',
        email: 'uyen+005@praxis-au.com',
        password: 'Abcd1234!',
        role: 'fan',
        displayName: 'Acount 005',
        clubName: 'Barcelona'
    },

    //member account
    barcelonaFan_008: {
        id: 'test008',
        email: 'uyen+003@praxis-au.com',
        password: 'Abcd1234!',
        role: 'fan',
        displayName: 'Acount 003',
        clubName: 'Barcelona'
    },

    changepwd_account: {
        id: 'test008',
        email: 'uyen+007@praxis-au.com',
        password: 'NewPass7047!@',
        role: 'fan',
        displayName: 'Acount 007',
        clubName: 'Barcelona'
    },

    // J06-TC08: Guest account for "Guest is restricted from commenting" scenario.
    // role: 'fan' = guest is a fan with restricted/unverified permissions (app shows "permission denied" when commenting).
    guestMember: {
        id: 'guestMember',
        email: 'riya04macwan+guest@gmail.com',
        password: 'Chocolatecake@123',
        role: 'fan',
        displayName: 'Guest Member',
        clubName: 'Barcelona'
    },

    // J02-TC04: Member already in 3 Premier League clubs; 4th add must show league limit (TD-J02-04). DB seed required.
    riya_member_3clubs: {
        id: 'riya_member_3clubs',
        email: 'riya04macwan+scan03@gmail.com',
        password: 'Chocolatecake@123',
        role: 'fan',
        displayName: 'RiyaScan03',
        clubName: 'Barcelona'
    },

    // RBS-509 / J06-TC02: Member with insufficient credits (5); credit_post_idea=100
    // Test data must seed this user with 5 participation credits (TD-J06-07)
    lowCreditMember: {
        id: 'lowCreditMember',
        email: 'riya04macwan+01@gmail.com',
        password: 'Chocolatecake@123',
        role: 'fan',
        displayName: 'Low Credit Member',
        clubName: 'Chelsea'
    },


    // Child Account Placeholder
    childAccount_001: {
        id: 'child001',
        email: 'uyen+004@praxis-au.com',
        password: 'Abcd1234!',
        role: 'fan',
        displayName: 'Child Account 001',
        clubName: 'Barcelona'
    },

    // Management Accounts
    chelseaMgmt_001: {
        id: 'mgmt001',
        email: 'devemoc489@skrak.com',
        password: 'U9dqSmjp^2%H*WB',
        role: 'management',
        displayName: 'Test Management 001',
        clubName: 'Chelsea'
    },

    barcelonaMgmt_001: {
        id: 'mgmt002',
        email: 'ntdo.13cdt1@gmail.com',
        password: 'Sportheist123@',
        role: 'management',
        displayName: 'Test Management 002',
        clubName: 'Barcelona'
    },

    // Sponsor Accounts (Fans who create ideas)
    sponsor001: {
        id: 'sponsor001',
        email: 'sponsor001@sportsheist.test',
        password: 'Sponsor@123456',
        role: 'sponsor',
        displayName: 'Test Sponsor 001',
        clubName: 'SportsHeist Demo Club'
    },

    sponsor002: {
        id: 'sponsor002',
        email: 'sponsor002@sportsheist.test',
        password: 'Sponsor@123456',
        role: 'sponsor',
        displayName: 'Test Sponsor 002',
        clubName: 'SportsHeist Demo Club'
    },

    // RBS-494: Parent account for adding an existing child to a second club
    brucewayne5: {
        id: 'brucewayne5',
        email: 'khuzemamaru828+005@gmail.com',
        password: 'Test1234!',
        role: 'fan',
        displayName: 'Bruce Wayne 5',
        clubName: 'Barcelona'
    },

    // RBS-555 / RBS-557: Dedicated account for restrict/unrestrict member scenarios only.
    bruceWayne: {
        id: 'bruceWayne',
        email: 'khuzemamaru828+003@gmail.com',
        password: 'Test1234!',
        role: 'fan',
        displayName: 'Bruce Wayne',
        firstName: 'Bruce',
        lastName: 'Wayne',
        clubName: 'Barcelona'
    },

    //2FA
    securityAccount: {
        id: 'securityAccount',
        email: 'test-account@mailinator.com',
        password: 'Abcd1234!',
        role: 'fan',
        displayName: 'Test Account',
        firstName: 'Test',
        lastName: 'Account',
        clubName: 'Barcelona'
    },

    // Bulk Fan Accounts for Liking/Voting simulation
    bulkFan001: {
        id: 'bulkFan001',
        email: 'bulkfan001@sportsheist.test',
        password: 'BulkFan@123',
        role: 'fan',
        displayName: 'Bulk Fan 001',
        clubName: 'SportsHeist Demo Club'
    },

    bulkFan002: {
        id: 'bulkFan002',
        email: 'bulkfan002@sportsheist.test',
        password: 'BulkFan@123',
        role: 'fan',
        displayName: 'Bulk Fan 002',
        clubName: 'SportsHeist Demo Club'
    },

    // ... Add more bulk fans as needed
};

/**
 * Helper function to get test account by ID
 */
export function getTestAccount(accountId: string): TestAccount {
    const account = testAccounts[accountId];
    if (!account) {
        throw new Error(`Test account "${accountId}" not found in test-accounts.ts`);
    }
    return account;
}

/**
 * Helper function to get multiple test accounts by role
 */
export function getTestAccountsByRole(role: TestAccount['role']): TestAccount[] {
    return Object.values(testAccounts).filter(account => account.role === role);
}

/**
 * Helper to generate bulk fan accounts (for simulation)
 */
export function generateBulkFanAccounts(count: number, startIndex: number = 1): TestAccount[] {
    const bulkAccounts: TestAccount[] = [];
    for (let i = startIndex; i < startIndex + count; i++) {
        bulkAccounts.push({
            id: `bulkFan${String(i).padStart(3, '0')}`,
            email: `bulkfan${String(i).padStart(3, '0')}@sportsheist.test`,
            password: 'BulkFan@123',
            role: 'fan',
            displayName: `Bulk Fan ${String(i).padStart(3, '0')}`,
            clubName: 'SportsHeist Demo Club'
        });
    }
    return bulkAccounts;
}

/**
 * Test data for War Room scenarios
 */
export interface IdeaTestData {
    title: string;
    description: string;
    type: 'position' | 'decision';
    ideaStageDuration: string;
    votingStageDuration: string;
    bond: number;
    delayPost?: 'Now' | 'In an hours' | 'In two hours' | 'In three hours' | 'In five hours' | string;
}

export const ideaTestData: Record<string, IdeaTestData> = {
    positionIdea001: {
        title: 'Idea',
        description: 'The current attacking lineup needs reinforcement to compete at the highest level',
        type: 'position',
        ideaStageDuration: '4 Minutes',
        votingStageDuration: '3 Minutes',
        bond: 100
    },

    positionIdea002: {
        title: 'Support local youth academy',
        description: 'Invest more resources in developing young talents from our community',
        type: 'position',
        ideaStageDuration: '1 Minutes',
        votingStageDuration: '2 minutes',
        bond: 150
    },

    decisionIdea001: {
        title: 'Start Player X in next match',
        description: 'Player X has been in excellent form and deserves to start',
        type: 'decision',
        ideaStageDuration: '1 Minutes',
        votingStageDuration: '2 Minutes',
        bond: 200
    },

    decisionIdea002: {
        title: 'Change formation to 4-3-3',
        description: 'Our current 4-4-2 is not working, we need more attacking options',
        type: 'decision',
        ideaStageDuration: '1 minute',
        votingStageDuration: '2 minutes',
        bond: 250
    },

    scheduledIdea001: {
        title: 'Bring back retro jersey design',
        description: 'Fans want to see the classic 90s design for next season',
        type: 'position',
        ideaStageDuration: '3 Minutes',
        votingStageDuration: '3 Minutes',
        bond: 100,
        delayPost: 'In an hours'
    },

    shortDurationIdea: {
        title: 'Short',
        description: 'This idea should lapse quickly for testing purposes',
        type: 'position',
        ideaStageDuration: '3 Minutes',
        votingStageDuration: '3 Minutes',
        bond: 100
    },

    vetoHoldIdea: {
        title: 'VetoTest',
        description: 'Idea for testing the veto hold and appeal flow',
        type: 'position',
        ideaStageDuration: '10 Minutes',
        votingStageDuration: '10 Minutes',
        bond: 100
    },

    insufficientCreditsIdea001: {
        title: 'Idea',
        description: 'Insufficient credits test idea',
        type: 'position',
        ideaStageDuration: '3 Minutes',
        votingStageDuration: '3 Minutes',
        bond: 100
    }
};

/**
 * Helper function to get idea test data
 */
export function getIdeaTestData(ideaId: string): IdeaTestData {
    const idea = ideaTestData[ideaId];
    if (!idea) {
        throw new Error(`Idea test data "${ideaId}" not found in test-accounts.ts`);
    }
    return idea;
}

/**
 * Club configuration for testing
 */
export interface ClubTestConfig {
    clubName: string;
    totalFans: number;
    likeThresholdPercent: number;
    likeThresholdCount: number;
    approvalThresholdPercent: number;
    allowFanOnFieldDecision: boolean;
    vetoRejectWindow: string;
}

export const clubTestConfig: ClubTestConfig = {
    clubName: 'SportsHeist Demo Club',
    totalFans: 10000,
    likeThresholdPercent: 5,
    likeThresholdCount: 500, // 5% of 10000
    approvalThresholdPercent: 65,
    allowFanOnFieldDecision: true,
    vetoRejectWindow: '24 hours'
};
