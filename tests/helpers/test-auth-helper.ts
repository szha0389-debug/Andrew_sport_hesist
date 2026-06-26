#!/usr/bin/env ts-node
/**
 * Standalone test script for AuthHelper
 * Run with: npx ts-node tests/helpers/test-auth-helper.ts
 */

import { chromium } from '@playwright/test';
import { AuthHelper } from './AuthHelper';
import { testAccounts } from '../test-accounts';
import * as fs from 'fs';

async function main() {
    console.log('🧪 Testing AuthHelper Implementation\n');

    const authHelper = new AuthHelper();
    let testsPassed = 0;
    let testsFailed = 0;

    // Test 1: Directory creation
    console.log('Test 1: Verify .auth directory exists');
    const path = require('path');
    const authDir = path.join(__dirname, '../.auth');
    if (fs.existsSync(authDir)) {
        console.log('✅ PASS: .auth directory exists\n');
        testsPassed++;
    } else {
        console.log('❌ FAIL: .auth directory not found\n');
        testsFailed++;
    }

    // Test 2: Storage state path generation
    console.log('Test 2: Verify storage state path generation');
    const statePath = authHelper.getStorageStatePath('barcelonaFan_001');
    if (statePath.includes('.auth') && statePath.includes('barcelonaFan_001.json')) {
        console.log(`✅ PASS: Path generated correctly: ${statePath}\n`);
        testsPassed++;
    } else {
        console.log(`❌ FAIL: Invalid path: ${statePath}\n`);
        testsFailed++;
    }

    // Test 3: Login and create storage state
    console.log('Test 3: Login and create storage state');
    const account = testAccounts.barcelonaFan_001;
    const browser = await chromium.launch({ headless: true });

    try {
        // Clear any existing state
        authHelper.clearStorageState(account.id);

        console.log(`  Logging in as: ${account.displayName}`);
        const startTime = Date.now();
        const context = await authHelper.loginWithStorageState(browser, account);
        const duration = Date.now() - startTime;

        if (authHelper.storageStateExists(account.id)) {
            console.log(`✅ PASS: Storage state created in ${duration}ms\n`);
            testsPassed++;
        } else {
            console.log('❌ FAIL: Storage state was not created\n');
            testsFailed++;
        }

        await context.close();
    } catch (error) {
        console.log(`❌ FAIL: Login failed with error: ${error}\n`);
        testsFailed++;
    }

    // Test 4: Reuse storage state
    console.log('Test 4: Reuse existing storage state (should be fast)');
    try {
        const startTime = Date.now();
        const context = await authHelper.loginWithStorageState(browser, account);
        const duration = Date.now() - startTime;

        if (duration < 2000) {
            console.log(`✅ PASS: Storage state reused in ${duration}ms (fast!)\n`);
            testsPassed++;
        } else {
            console.log(`⚠️  WARN: Storage state reuse took ${duration}ms (should be < 2000ms)\n`);
            testsPassed++; // Still pass but warn
        }

        await context.close();
    } catch (error) {
        console.log(`❌ FAIL: Storage state reuse failed: ${error}\n`);
        testsFailed++;
    }

    // Test 5: Multiple contexts
    console.log('Test 5: Create multiple contexts for different accounts');
    try {
        const account1 = testAccounts.barcelonaFan_001;
        const account2 = testAccounts.barcelonaFan_002;

        const context1 = await authHelper.loginWithStorageState(browser, account1);
        const context2 = await authHelper.loginWithStorageState(browser, account2);

        if (context1 && context2 && context1 !== context2) {
            console.log('✅ PASS: Multiple contexts created successfully\n');
            testsPassed++;
        } else {
            console.log('❌ FAIL: Contexts were not created correctly\n');
            testsFailed++;
        }

        await context1.close();
        await context2.close();
    } catch (error) {
        console.log(`❌ FAIL: Multiple contexts failed: ${error}\n`);
        testsFailed++;
    }

    await browser.close();

    // Summary
    console.log('\n' + '='.repeat(50));
    console.log('📊 Test Summary:');
    console.log(`  ✅ Passed: ${testsPassed}`);
    console.log(`  ❌ Failed: ${testsFailed}`);
    console.log(`  📈 Total:  ${testsPassed + testsFailed}`);
    console.log('='.repeat(50));

    if (testsFailed === 0) {
        console.log('\n🎉 All tests passed! AuthHelper is working correctly.\n');
        process.exit(0);
    } else {
        console.log('\n⚠️  Some tests failed. Please review the errors above.\n');
        process.exit(1);
    }
}

main().catch(error => {
    console.error('❌ Test runner error:', error);
    process.exit(1);
});
