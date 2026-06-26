import { test, expect, chromium } from '@playwright/test';
import { AuthHelper } from './AuthHelper';
import { testAccounts } from '../test-accounts';

/**
 * Test suite for AuthHelper - Storage State & Multi-Account functionality
 * This validates Phase 1 implementation before adding to main test flows
 */
test.describe('AuthHelper - Storage State Management', () => {
    let authHelper: AuthHelper;

    test.beforeAll(() => {
        authHelper = new AuthHelper();
    });

    test('should create .auth directory on initialization', () => {
        const fs = require('fs');
        const path = require('path');
        const authDir = path.join(__dirname, '../.auth');

        expect(fs.existsSync(authDir)).toBeTruthy();
        console.log('✅ .auth directory exists');
    });

    test('should generate storage state file path correctly', () => {
        const accountId = 'barcelonaFan_001';
        const path = authHelper.getStorageStatePath(accountId);

        expect(path).toContain('.auth');
        expect(path).toContain('barcelonaFan_001.json');
        console.log(`✅ Storage state path: ${path}`);
    });

    test('should login and save storage state for an account', async () => {
        const account = testAccounts.barcelonaFan_001;
        const browser = await chromium.launch();

        // Clear any existing storage state first
        authHelper.clearStorageState(account.id);
        expect(authHelper.storageStateExists(account.id)).toBeFalsy();

        // Login and create storage state
        const context = await authHelper.loginWithStorageState(browser, account);
        expect(context).toBeDefined();

        // Verify storage state file was created
        expect(authHelper.storageStateExists(account.id)).toBeTruthy();
        console.log('✅ Storage state created and saved');

        await context.close();
        await browser.close();
    });

    test('should reuse existing storage state on subsequent login', async () => {
        const account = testAccounts.barcelonaFan_001;
        const browser = await chromium.launch();

        // Ensure storage state exists from previous test
        expect(authHelper.storageStateExists(account.id)).toBeTruthy();

        const startTime = Date.now();
        const context = await authHelper.loginWithStorageState(browser, account);
        const duration = Date.now() - startTime;

        expect(context).toBeDefined();
        console.log(`✅ Reused storage state in ${duration}ms (should be < 1000ms)`);

        // Verify it was fast (storage state reuse is much faster than actual login)
        expect(duration).toBeLessThan(2000); // Should be very fast

        await context.close();
        await browser.close();
    });

    test('should create multiple contexts for different accounts', async () => {
        const account1 = testAccounts.barcelonaFan_001;
        const account2 = testAccounts.barcelonaFan_002;
        const browser = await chromium.launch();

        // Create contexts for both accounts
        const context1 = await authHelper.loginWithStorageState(browser, account1);
        const context2 = await authHelper.loginWithStorageState(browser, account2);

        expect(context1).toBeDefined();
        expect(context2).toBeDefined();
        expect(context1).not.toBe(context2); // Different contexts

        console.log('✅ Multiple contexts created successfully');

        await context1.close();
        await context2.close();
        await browser.close();
    });

    test('should clear storage state for an account', () => {
        const accountId = 'barcelonaFan_001';

        // Ensure it exists
        expect(authHelper.storageStateExists(accountId)).toBeTruthy();

        // Clear it
        authHelper.clearStorageState(accountId);

        // Verify it's gone
        expect(authHelper.storageStateExists(accountId)).toBeFalsy();
        console.log('✅ Storage state cleared successfully');
    });

    test.skip('should generate storage states for multiple accounts', async () => {
        // Skip this test by default as it's slow (actual login for multiple accounts)
        // Run manually with: npx playwright test helpers/test-auth-helper.spec.ts --grep "generate storage states"

        const accounts = [
            testAccounts.barcelonaFan_001,
            testAccounts.barcelonaFan_002,
            testAccounts.chelseaMgmt_001,
        ];

        await authHelper.generateStorageStates(accounts);

        // Verify all storage states were created
        for (const account of accounts) {
            expect(authHelper.storageStateExists(account.id)).toBeTruthy();
        }

        console.log('✅ Generated storage states for all accounts');
    });
});
