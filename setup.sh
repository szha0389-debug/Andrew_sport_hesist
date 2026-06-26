#!/bin/bash

# Setup script for Sport Heist Automation Project
# This script helps new developers get started quickly

set -e

echo "🚀 Setting up Sport Heist Automation Project..."
echo ""

# Check if .env already exists
if [ -f ".env" ]; then
    echo "⚠️  .env file already exists!"
    read -p "Do you want to overwrite it? (y/N): " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        echo "❌ Setup cancelled. Keeping existing .env file."
        exit 0
    fi
fi

# Copy .env.example to .env
echo "📝 Creating .env file from .env.example..."
cp .env.example .env
echo "✅ .env file created!"
echo ""

# Prompt user for configuration
echo "⚙️  Please provide the following configuration values:"
echo ""

# TestRail Configuration
echo "📊 TestRail Configuration:"
read -p "TestRail URL (e.g., https://your-domain.testrail.io): " testrail_url
read -p "TestRail Username (email): " testrail_username
read -p "TestRail API Key: " testrail_api_key
read -p "TestRail Project ID: " testrail_project_id
echo ""

# Environment URLs
echo "🌍 Environment URLs:"
read -p "DEV Base URL: " base_url_dev
read -p "STAGING Base URL: " base_url_staging
read -p "PROD Base URL: " base_url_prod
echo ""

# Update .env file
echo "💾 Updating .env file with your configuration..."

if [[ "$OSTYPE" == "darwin"* ]]; then
    # macOS
    sed -i '' "s|TESTRAIL_URL=.*|TESTRAIL_URL=$testrail_url|" .env
    sed -i '' "s|TESTRAIL_USERNAME=.*|TESTRAIL_USERNAME=$testrail_username|" .env
    sed -i '' "s|TESTRAIL_API_KEY=.*|TESTRAIL_API_KEY=$testrail_api_key|" .env
    sed -i '' "s|TESTRAIL_PROJECT_ID=.*|TESTRAIL_PROJECT_ID=$testrail_project_id|" .env
    sed -i '' "s|BASE_URL_DEV=.*|BASE_URL_DEV=$base_url_dev|" .env
    sed -i '' "s|BASE_URL_STAGING=.*|BASE_URL_STAGING=$base_url_staging|" .env
    sed -i '' "s|BASE_URL_PROD=.*|BASE_URL_PROD=$base_url_prod|" .env
else
    # Linux
    sed -i "s|TESTRAIL_URL=.*|TESTRAIL_URL=$testrail_url|" .env
    sed -i "s|TESTRAIL_USERNAME=.*|TESTRAIL_USERNAME=$testrail_username|" .env
    sed -i "s|TESTRAIL_API_KEY=.*|TESTRAIL_API_KEY=$testrail_api_key|" .env
    sed -i "s|TESTRAIL_PROJECT_ID=.*|TESTRAIL_PROJECT_ID=$testrail_project_id|" .env
    sed -i "s|BASE_URL_DEV=.*|BASE_URL_DEV=$base_url_dev|" .env
    sed -i "s|BASE_URL_STAGING=.*|BASE_URL_STAGING=$base_url_staging|" .env
    sed -i "s|BASE_URL_PROD=.*|BASE_URL_PROD=$base_url_prod|" .env
fi

echo "✅ .env file updated successfully!"
echo ""

# Install dependencies
echo "📦 Installing dependencies..."
npm install
echo "✅ Dependencies installed!"
echo ""

# Install Playwright browsers
echo "🌐 Installing Playwright browsers..."
npx playwright install
echo "✅ Playwright browsers installed!"
echo ""

echo "🎉 Setup complete! You're ready to run tests."
echo ""
echo "📚 Next steps:"
echo "  - Run all tests: npm run test"
echo "  - Run auth tests: npm run test:authen"
echo "  - Run on staging: npm run test:smoke staging"
echo ""
echo "💡 For more information, check the README.md file."
