import { defineConfig, devices } from '@playwright/test';
import { defineBddConfig } from 'playwright-bdd';
import * as dotenv from 'dotenv';

dotenv.config();

const env = process.env.ENV || 'staging';
const baseUrlKey = `BASE_URL_${env.toUpperCase()}`;
const baseURL = process.env[baseUrlKey];

if (!baseURL) {
  console.warn(`Warning: ${baseUrlKey} is not defined in .env file. using default staging url if available`);
}

const testDir = defineBddConfig({
  features: 'tests/features/**/*.feature',
  steps: ['tests/steps/**/*.ts', 'tests/fixtures.ts'],
  tags: 'not @Hold', // Globally ignore scenarios tagged with @Hold
});

export default defineConfig({
  testDir,
  timeout: 420000,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  workers: process.env.CI ? 1 : 1,
  reporter: [
    ['list'], // Console output only
    ['html', { open: 'never', outputFolder: 'playwright-report' }],
    ['json', { outputFile: 'test-results/results.json' }],
    ['allure-playwright', {
      outputFolder: 'allure-results',
      detail: true,
      suiteTitle: true,
    }],
    ...(process.env.REPORT_TO_TESTRAIL ? [['playwright-testrail-reporter', {
      username: process.env.TESTRAIL_USERNAME,
      apiKey: process.env.TESTRAIL_API_KEY,
      projectId: process.env.TESTRAIL_PROJECT_ID,
      url: process.env.TESTRAIL_URL,
      // Use the following to extract ID from tags like @C123
      lookupTestRunId: true,
      testCaseIdRegex: 'C\\d+',
      includeAllCases: true,
    }]] as const : [])
  ],
  use: {
    baseURL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    ignoreHTTPSErrors: true,
  },

  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
