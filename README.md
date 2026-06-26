# Sport Heist - E2E Automation Testing

Automated end-to-end testing suite for Sport Heist application using Playwright with BDD (Behavior-Driven Development) approach.

## 🚀 Tech Stack

- **Framework**: [Playwright](https://playwright.dev/) v1.58.1
- **BDD**: [playwright-bdd](https://github.com/vitalets/playwright-bdd) v8.4.2
- **Language**: TypeScript
- **Test Management**: TestRail Integration
- **CI/CD**: GitHub Actions (optional)

## 📁 Project Structure

```
sport-heist-automation/
├── tests/
│   ├── features/           # Gherkin feature files
│   │   └── authen.feature  # Authentication test scenarios
│   ├── steps/              # Step definitions
│   │   └── authen.steps.ts
│   ├── pages/              # Page Object Models
│   │   ├── AuthenPage.ts
│   │   └── OnboardingPage.ts
│   └── fixtures.ts         # Custom Playwright fixtures
├── .features-gen/          # Auto-generated test files (gitignored)
├── playwright.config.ts    # Playwright configuration
├── .env.example            # Environment variables template
└── package.json
```

### Installation

#### Quick Setup (Recommended)

Run the interactive setup script:
```bash
git clone <repository-url>
cd sport-heist-automation
./setup.sh
```

This script will:
- ✅ Create `.env` file from template
- ✅ Guide you through configuration
- ✅ Install all dependencies
- ✅ Install Playwright browsers

#### Manual Setup

1. Clone the repository:
```bash
git clone <repository-url>
cd sport-heist-automation
```

2. Install dependencies:
```bash
npm install
```

3. Install Playwright browsers:
```bash
npx playwright install
```

4. Configure environment:
```bash
cp .env.example .env
# Edit .env with your actual configuration values
```

**Required Environment Variables:**
```env
# TestRail Configuration
TESTRAIL_URL=https://your-domain.testrail.io
TESTRAIL_USERNAME=your-email@example.com
TESTRAIL_API_KEY=your-api-key
TESTRAIL_PROJECT_ID=1

# Environment URLs
BASE_URL_DEV=https://dev.sport-heist.thedigitalba.com.au
BASE_URL_STAGING=https://stg.sport-heist.thedigitalba.com.au
BASE_URL_PROD=https://sport-heist.thedigitalba.com.au
```

> **Note:** Never commit `.env` file to git. It's already in `.gitignore`.

### CI/CD Setup

For GitHub Actions, add these secrets to your repository:
1. Go to **Settings** → **Secrets and variables** → **Actions**
2. Add the following secrets:
   - `TESTRAIL_URL`
   - `TESTRAIL_USERNAME`
   - `TESTRAIL_API_KEY`
   - `TESTRAIL_PROJECT_ID`
   - `BASE_URL_DEV`
   - `BASE_URL_STAGING`
   - `BASE_URL_PROD`

The workflow will automatically inject these as environment variables during test execution.

## 🤖 AI Agent Workflows

This project includes three powerful AI-powered Playwright workflows that automate test planning, generation, and debugging:

### 1. **Playwright Test Planner** 📋
**Purpose:** Generate comprehensive test plans by exploring and analyzing your web application

**How to use:**
```bash
# Navigate to Copilot terminal and run the agent
@playwright-test-planner Create a comprehensive test plan for the login page at https://stg.sport-heist.thedigitalba.com.au/en/auth/sign-in
```

**What it does:**
- Explores the application interface interactively
- Identifies all interactive elements and user flows
- Generates detailed test scenarios (happy paths, edge cases, validations)
- Creates structured markdown test plan
- Covers positive and negative test cases

**Output:** A markdown file with structured test scenarios ready for implementation

---

### 2. **Playwright Test Generator** 🔧
**Purpose:** Automatically generate Playwright test code from test plans

**How to use:**
```bash
# Generate tests from a test plan
@playwright-test-generator Generate Playwright tests based on the test plan in specs/login-plan.md
```

**What it does:**
- Reads your test plan (markdown file)
- Executes each step in a real browser
- Records interactions and generates Playwright code
- Creates individual `.spec.ts` test files
- Follows BDD best practices

**Output:** Production-ready Playwright test files with proper structure and assertions

---

### 3. **Playwright Test Healer** 🩹
**Purpose:** Automatically debug and fix failing Playwright tests

**How to use:**
```bash
# Fix failing tests automatically
@playwright-test-healer Fix all failing tests in the tests/ directory
```

**What it does:**
- Runs all tests to identify failures
- Debugs each failing test systematically
- Analyzes DOM, selectors, and errors
- Updates locators and assertions
- Re-runs tests to verify fixes
- Marks unfixable tests as `test.fixme()`

**Output:** Fixed test files with updated selectors and logic

---

### 📚 Workflow Best Practices

**Recommended Flow:**
1. **Plan** → Use `@playwright-test-planner` to explore app and create test scenarios
2. **Generate** → Use `@playwright-test-generator` to create test code from plans
3. **Heal** → Use `@playwright-test-healer` when tests fail after app changes

**Example Complete Workflow:**
```bash
# Step 1: Create test plan
@playwright-test-planner Create test plan for user registration flow at https://stg.sport-heist.thedigitalba.com.au/en/auth/sign-up

# Step 2: Generate tests from plan
@playwright-test-generator Generate tests from specs/registration-plan.md

# Step 3: Run tests
npm run test

# Step 4: If tests fail, heal them
@playwright-test-healer Fix failing registration tests
```

---


## 🎯 Running Tests

### Generate BDD Tests
```bash
npm run bddgen
```

### Run All Tests
```bash
npm test
```

### Run with UI Mode (Recommended for Development)
```bash
npm run test:ui
```

### Run with Browser Visible
```bash
npm run test:headed
```

### Run Specific Test Suites
```bash
# Smoke tests only
npm run test:smoke

# Regression tests only
npm run test:regression

# Critical tests only
npm run test:critical
```

### Debug Mode
```bash
npm run test:debug
```

### TestRail Integration
```bash
# Run and report to TestRail
npm run test:testrail

# Run smoke tests and report to TestRail
npm run test:testrail:smoke

# Run regression tests and report to TestRail
npm run test:testrail:regression
```

## 📝 Writing Tests

### Feature Files (Gherkin)

Create `.feature` files in `tests/features/`:

```gherkin
Feature: Authentication

  @C71 @regression @smoke @critical
  Scenario: Verify user can sign up successfully
    Given I am on the Sign Up page
    When I enter a valid email for signup
    And I enter a valid password for signup
    And I click the Continue button
    Then I should be logged in successfully
```

### Step Definitions

Implement steps in `tests/steps/`:

```typescript
import { Given, When, Then } from '../fixtures';
import { AuthenPage } from '../pages/AuthenPage';

Given('I am on the Sign Up page', async ({ page }) => {
  const authenPage = new AuthenPage(page);
  await authenPage.gotoSignUp();
});
```

### Page Objects

Create page objects in `tests/pages/`:

```typescript
export class AuthenPage {
  readonly page: Page;
  readonly signUpButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.signUpButton = page.locator('button:has-text("Sign Up")');
  }

  async gotoSignUp() {
    await this.page.goto('/en/auth/sign-up');
  }
}
```

## 🏷️ Test Tags

- `@smoke` - Critical smoke tests
- `@regression` - Full regression suite
- `@critical` - Critical path tests
- `@Cxx` - TestRail case IDs (e.g., @C71, @C64)

## 🌍 Environment Configuration

Configure environments in `.env`:

```env
BASE_URL_STAGING=https://stg.sport-heist.thedigitalba.com.au
BASE_URL_DEV=https://dev.sport-heist.thedigitalba.com.au
BASE_URL_PROD=https://sport-heist.thedigitalba.com.au

TESTRAIL_HOST=your-testrail-instance.com
TESTRAIL_USERNAME=your-username
TESTRAIL_API_KEY=your-api-key
TESTRAIL_PROJECT_ID=1
```

## 📊 Test Reports

### Allure Report (Primary)

After test execution, **Allure Report automatically opens** with a beautiful UI featuring:
- Test list on the left sidebar
- Detailed test information on the right
- Screenshots, videos, and traces for failed tests
- Test history and trends
- Categorized failures

The report is automatically served after running any test command:
```bash
npm run test:smoke
# Tests run → Allure report opens automatically at http://127.0.0.1:<random-port>
```

**Manual Allure Commands:**
```bash
# Serve existing results (auto-opens browser)
npm run allure:serve

# Generate static HTML report
npm run allure:generate

# Open generated report
npm run allure:open
```

### Playwright HTML Report (Optional)

If you need the Playwright HTML report:
```bash
npx playwright show-report
```

**Report Locations:**
- `allure-results/` - Raw Allure test results (gitignored)
- `allure-report/` - Generated Allure HTML report (gitignored)
- `playwright-report/` - Playwright HTML report (gitignored)
- `test-results/` - Test artifacts: screenshots, videos, traces (gitignored)

## 🔧 Troubleshooting

### BDD Generation Fails
```bash
# Clean generated files and regenerate
rm -rf .features-gen specs
npm run bddgen
```

### Tests Fail to Find Elements
- Check if selectors in Page Objects are up-to-date
- Verify the application is running on the correct environment
- Use `test:headed` or `test:ui` mode to debug visually

### Environment Issues
- Ensure `.env` file exists and contains correct values
- Verify `ENV` variable is set correctly in npm scripts

## 🤝 Contributing

1. Create a feature branch
2. Write/update feature files and step definitions
3. Run `npm run bddgen` to generate tests
4. Run tests locally: `npm run test:ui`
5. Commit changes (excluding `.features-gen/` and `specs/`)
6. Create a pull request

## 📚 Resources

- [Playwright Documentation](https://playwright.dev/)
- [playwright-bdd Documentation](https://vitalets.github.io/playwright-bdd/)
- [Cucumber/Gherkin Syntax](https://cucumber.io/docs/gherkin/)
- [TestRail API](https://www.gurock.com/testrail/docs/api)

## 📄 License

ISC
