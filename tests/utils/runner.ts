const { execSync } = require('child_process');
const dotenv = require('dotenv');
const path = require('path');

// Load environment variables
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const args = process.argv.slice(2);
const validEnvs = ['dev', 'staging', 'prod'];

// Parse arguments
let env = 'staging'; // Default environment
const otherArgs: string[] = [];

args.forEach(arg => {
    if (validEnvs.includes(arg)) {
        env = arg;
    } else {
        otherArgs.push(arg);
    }
});

// Set BASE_URL based on environment
const baseUrlKey = `BASE_URL_${env.toUpperCase()}`;
const baseUrl = process.env[baseUrlKey];

if (!baseUrl) {
    console.error(`Error: ${baseUrlKey} is not defined in .env file.`);
    process.exit(1);
}

console.log(`Running tests in ${env} environment`);
console.log(`Base URL: ${baseUrl}`);

// Construct the command
// We pass the environment as an env var ENV to Playwright, and also set the BASE_URL explicitly if needed,
// but since we modify playwright.config.ts to read ENV, passing ENV is enough.
// effectively: ENV=staging npx playwright test ...
const command = `cross-env ENV=${env} npx playwright test ${otherArgs.join(' ')}`;

try {
    execSync(command, { stdio: 'inherit' });
} catch (error) {
    process.exit(1);
}
