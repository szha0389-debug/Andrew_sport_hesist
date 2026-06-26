#!/bin/bash
set -e

REPO_DIR="/home/github-runner/sport-heist"
REPORT_DIR="/var/www/html/sportsheist-report"
LOG_FILE="$REPO_DIR/nightly.log"

echo "=============================" >> $LOG_FILE
echo "Started: $(date)" >> $LOG_FILE

cd $REPO_DIR

# Pull latest code
git pull origin main >> $LOG_FILE 2>&1

# Install any new dependencies
npm ci >> $LOG_FILE 2>&1

# Clean previous results
rm -rf allure-results allure-report playwright-report test-results

# Run full test suite
ENV=staging npx bddgen >> $LOG_FILE 2>&1
ENV=staging npx playwright test --workers=1 >> $LOG_FILE 2>&1 || true  # don't stop on failure

# Generate Allure report
allure generate allure-results --clean -o $REPORT_DIR >> $LOG_FILE 2>&1

echo "Finished: $(date)" >> $LOG_FILE
echo "Report: https://ec2-54-153-152-63.ap-southeast-2.compute.amazonaws.com/sportsheist-report" >> $LOG_FILE
