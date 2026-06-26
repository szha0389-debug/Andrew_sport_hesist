Feature: Manager Actions

  Rule: Management can unrestrict a member

    @RBS-557 @issue=RBS-840 @regression
    Scenario: Unrestricted member regains full access to like idea, vote proposal, join locker room and fan stadium

      # ── Setup: Ensure member is restricted ──────────────────────────────────
      Given I login with storage state as management "barcelonaMgmt_001"
      When I go to club settings
      And I click the "Members" tab in Club Settings
      And I find and open member "bruceWayne" in the member list
      And I restrict the member account if not already restricted

      # ── Unrestrict the member ────────────────────────────────────────────────
      When I go to club settings
      And I click the "Members" tab in Club Settings
      And I find and open member "bruceWayne" in the member list
      And I click the member options button
      And I select "Remove Restriction" from member options
      And I confirm removing the restriction

      # ── Verify full access after unrestriction ───────────────────────────────
      When I login with storage state as fan "bruceWayne"
      And I go to "War Room"
      Then "War Room" page should load

      When I click button "New Idea"
      And I click button "Continue"
      And I select idea type "Position"
      And I fill in the idea form with data "positionIdea001":
      And I click button "Submit"
      And I click button "Agree"
      Then the idea should appear in the "Ideas Stage"

      When I go to "Backchat"
      Then "Backchat" page should load

      When I attempt to join the Fan Stadium discussion
      Then I should see the chat input field

      When I go to "Backchat"
      Then "Backchat" page should load

  Rule: Restricted member cannot participate in War Room or Backchat

    @RBS-555 @regression
    Scenario: Restricted member is blocked from creating ideas, liking, and joining Backchat
      # ── Setup: ensure an idea exists for like restriction check ─────────────
      Given create single idea by user "barcelonaFan_001"

      # ── Manager restricts the member ────────────────────────────────────────
      When I login with storage state as management "barcelonaMgmt_001"
      And I go to club settings
      And I click the "Members" tab in Club Settings
      And I find and open member "bruceWayne" in the member list
      And I restrict the member account if not already restricted

      # ── Verify War Room restrictions ─────────────────────────────────────────
      When I login with storage state as fan "bruceWayne"
      And I go to "War Room"
      Then "War Room" page should load

      When I click button "New Idea"
      Then I should see the access restriction modal
      And I close the modal

      When I attempt to like an idea
      Then I should see the access restriction modal
      And I close the modal

      # ── Verify Backchat restrictions ─────────────────────────────────────────
      When I go to "Backchat"
      Then "Backchat" page should load

      When I attempt to join the Fan Stadium discussion
      Then I should see the message "You do not have permission to access this resource."

      When I refresh the page
      And I click button "New Locker Room"
      Then I should see the access restriction modal
      And I close the modal

      When I click on the first Live Locker Room
      Then I should see the message "You do not have permission to access this resource."

      # ── Teardown: restore member access for downstream tests ─────────────────
      When I login with storage state as management "barcelonaMgmt_001"
      And I go to club settings
      And I click the "Members" tab in Club Settings
      And I find and open member "bruceWayne" in the member list
      And I click the member options button
      And I select "Remove Restriction" from member options
      And I confirm removing the restriction

  Rule: Management can configure voting thresholds for proposals

    @J23-TC10 @J12-TC01 @J17-TC01 @issue=RBS-840 @regression
    Scenario: Manager updates club settings (thresholds, duration, price) and restores original values
      Given I login with storage state as management "barcelonaMgmt_001"
      When I go to club settings

      # 1. Update Thresholds (General Tab)
      And I save the current voting thresholds for proposals
      And I set the "Position Proposals" voting threshold to "70"
      And I set the "On-Field Decision Proposals" voting threshold to "70"
      And I set the "Off-Field Decision Proposals" voting threshold to "70"
      And I set the "Management Decision Proposals" voting threshold to "70"
      And I set the "Reject Veto Proposals" voting threshold to "70"

      # 2. Update Durations
      When I click the "Durations" tab in Club Settings
      And I save the value for "On-Field Decisions"
      And I change the setting for "On-Field Decisions" to a different option

      # 3. Update Credits
      When I click the "General" tab in Club Settings
      And I save the value for "Posting an Idea"
      And I change the setting for "Posting an Idea" to a different option

      # Save and reload
      And I refresh the page

      # 4. Verify Thresholds (Default Tab)
      Then the "Position Proposals" voting threshold should be "70"
      And the "On-Field Decision Proposals" voting threshold should be "70"
      And the "Off-Field Decision Proposals" voting threshold should be "70"
      And the "Management Decision Proposals" voting threshold should be "70"
      And the "Reject Veto Proposals" voting threshold should be "70"

      # 5. Verify Durations
      When I click the "Durations" tab in Club Settings
      Then the "On-Field Decisions" setting should be the changed option

      # 6. Verify Credits
      When I click the "General" tab in Club Settings
      Then the "Posting an Idea" setting should be the changed option

      # 7. Verify New Configurations (Thresholds, Durations, Credits)
      # We first note the user's credits before trying to create an idea
      When I login with storage state as fan "barcelonaFan_001"
      And I navigate to User Profile
      And I click tab "Account Settings"
      And I open Billing settings
      And I note my current credit balance

      # The API will test if the custom duration rules from Club Settings are correctly enforced
      When I try to create a position idea with less than the minimum duration saved for "On-Field Decisions" by user "barcelonaFan_001" and expect "failure"
      When I try to create a position idea with exactly the minimum duration saved for "On-Field Decisions" by user "barcelonaFan_001" and expect "success"

      # We refresh the Billing Settings and verify exactly the newly configured amount of credits was consumed
      When I refresh the page
      And I open Billing settings
      Then the available credits should be reduced by the changed amount for "Posting an Idea"

      # 8. Restore All
      When I login with storage state as management "barcelonaMgmt_001"
      When I go to club settings
      And I restore the saved voting thresholds for proposals
      When I click the "Durations" tab in Club Settings
      And I restore the saved value for "On-Field Decisions"
      When I click the "General" tab in Club Settings
      And I restore the saved value for "Posting an Idea"

      When I go to club settings
      And I click the "Members" tab in Club Settings
      Then the member list should be visible

  Rule: Management can export member list as CSV

    @J12-TC04 @smoke @issue=RBS-840
    Scenario: Manager selects all members and downloads CSV with required columns
      Given I login with storage state as management "barcelonaMgmt_001"
      When I go to club settings
      And I click the "Members" tab in Club Settings
      And I select all members in the member list
      And I download the member list as CSV
      Then the downloaded CSV should contain the required member columns

  Rule: Management can start a locker room and invite all members

    @regression
    Scenario: Manager creates a locker room and invites all members

      Given I login with storage state as management "barcelonaMgmt_001"
      When I go to "Backchat"
      And I click button "START A ROOM"
      And I fill in the room topic "Manager Auto Room"
      And I click "OPEN ROOM"
      And I click invite all users
      And I prepare to capture the room creation API response
      And I click button "CREATE ROOM & SEND INVITES"
      Then I should see the "Room created!" modal in Backchat
      And the room creation API should return 201 with invited members

  Rule: Management can create a multiple options club proposal

    @smoke
    Scenario: Manager creates a club proposal with 5 options and publishes it with a scheduled time

      Given I login with storage state as management "chelseaMgmt_001"
      When I go to "Club Proposals"
      And I click button "New Proposal"
      And I select "Multiple options" as the voting type
      And I fill in the club proposal title and description
      And I add 5 options with images to the club proposal
      And I set the club proposal voting duration to 5 minutes
      And I set the club proposal scheduled time to 30 minutes from now
      And I submit the club proposal
      Then the club proposal should appear with a scheduled indicator
      And the celery task should be scheduled for the club proposal

  Rule: Management can view all dashboard metrics

    # Have the issue here, will take a look soon
    @smoke
    Scenario: Manager views dashboard metrics, result details, and analytics charts
      Given I login with storage state as management "barcelonaMgmt_001"
      Then the manager dashboard should render
      When I navigate to the manager "Club Proposals" section
      And I select the "Results" tab in Club Proposals page
      And I click on the first card
      Then the detail view should not be blank
      When I navigate to the manager "Analytics" section
      Then all analytics charts should render with data
      When I click the analytics tab "Match Analytics"
      And I select the first option in the match dropdown
      Then the match analytics content should load
      When I click the analytics tab "User Demographics"
      Then all analytics charts should render with data

  Rule: Management can auto-cancel active proposals

    @J08-TC04 @regression
    Scenario: Manager cancels an active fan proposal and verifies credit refunds
      # 1. Setup via API
      When create single position proposals by user "barcelonaFan_001"
      And like created proposals by user "barcelonaFan_007"

      # 2. Sequential Manager Action via UI
      When I login with storage state as management "barcelonaMgmt_001"

      And I locate the active proposal and auto-cancel it
      And I confirm auto-cancellation

      # 3. Notification & Refund Verification
      When I login with storage state as fan "barcelonaFan_001"
      And I should receive an auto-cancel notification in the UI
      And I navigate to User Profile
      And I click tab "Account Settings"
      And I open Billing settings
      Then I should see the credit transaction refund for the cancelled proposal

  Rule: Management can manage member participation credits

    @J12-TC03 @smoke @issue=RBS-840
    Scenario: Manager adds and removes participation credits for a member and verifies balance changes

      # ── Generate random amounts once for the entire run ───────────────────────
      # addAmount is always greater than removeAmount so the member always has
      # enough credits to deduct, preventing false failures on low-balance accounts
      Given I generate random credit amounts for add and remove

      # ── Add Participation Credits ─────────────────────────────────────────────
      When I login with storage state as management "barcelonaMgmt_001"
      And I go to club settings
      And I click the "Manage Credits" tab in Club Settings
      And I search and select member "bruceWayne" in the member credits search
      And I click the "Add Participation Credits" credit action
      And I enter the generated add credit amount
      And I enter credit action reason "Automation test - adding participation credits"
      And I submit the credit action

      # ── Remove Participation Credits in the same management session ───────────
      # add > remove so the member always has enough credits to deduct
      And I go to club settings
      And I click the "Manage Credits" tab in Club Settings
      And I search and select member "bruceWayne" in the member credits search
      And I click the "Remove Participation Credits" credit action
      And I enter the generated remove credit amount
      And I enter credit action reason "Automation test - removing participation credits"
      And I submit the credit action

      # ── Verify both transactions as fan ──────────────────────────────────────
      When I login with storage state as fan "bruceWayne"
      And I navigate to User Profile
      And I open Credit Transactions
      Then I should see the add credit transaction entry
      And I should see the remove credit transaction entry

  Rule: Ideas Page — Review and Manage Ideas in the Management Portal

    @J23-TC04 @regression
    Scenario: Ideas Page — Review and Manage Ideas
      # Setup test data via Fan account
      Given I login with storage state as fan "barcelonaFan_001"
      And create single position proposals by user "barcelonaFan_001"

      # Manager executes the core test Steps
      When I login with storage state as management "barcelonaMgmt_001"
      And I go to "Ideas"
      Then the created idea should appear in Management Portal

      When I filter the Management Ideas list by "Positions" category
      Then filtering works and the created idea is visible

      When I open the details of the created idea in Management Portal
      Then the details drawer opens successfully

  Rule: API Security - Cross-Club Access

    @J19-TC02 @J16-TC03 @regression
    Scenario: Manager cannot patch another club's configuration
      Given I login with storage state as management "barcelonaMgmt_001"
      When I attempt to patch club config for UUID "fc6d89f5-c789-4a59-8609-383bccaca316"
      Then the API response status should indicate forbidden access

  Rule: Management can view the complete Activity & Revenue analytics dashboard

    @J16-TC01 @smoke
    Scenario: Manager views all Activity & Revenue fields and switches time filter tabs
      Given I login with storage state as management "barcelonaMgmt_001"
      When I navigate to the manager "Analytics" section
      Then the "Activity & Revenue" tab should be visible and active
      And all Activity & Revenue stat cards should be visible with values
      And all Activity & Revenue chart sections should be visible

      When I switch the analytics time filter to "Today"
      Then the Activity & Revenue dashboard should update within 3 seconds

      When I switch the analytics time filter to "Yesterday"
      Then the Activity & Revenue dashboard should update within 3 seconds

      When I switch the analytics time filter to "7D"
      Then the Activity & Revenue dashboard should update within 3 seconds

      When I switch the analytics time filter to "Season"
      Then the Activity & Revenue dashboard should update within 3 seconds

  Rule: Management can view match-specific analytics

    @J16-TC02 @smoke
    Scenario: Manager views match-specific analytics stats for a selected match
      Given I login with storage state as management "barcelonaMgmt_001"
      When I navigate to the manager "Analytics" section
      And I click the analytics tab "Match Analytics"
      And I select a match from the dropdown preferring live
      Then each match analytics stat should be visible with a value

  Rule: Management can create a single choice club proposal

    @J23-TC02 @RBS-614 @regression @smoke
    Scenario: Manager creates a single choice proposal and fan views it
      Given I login with storage state as management "barcelonaMgmt_001"
      When I go to "Club Proposals"
      And I click button "New Proposal"
      And I select logic "Support or reject" and category "Position"
      And I enter a title and description for the single choice proposal
      And I submit the single choice proposal
      Then the proposal should be created successfully
      And the created proposal should appear in the Club Proposals list

      When I login with storage state as fan "barcelonaFan_001"
      And I go to "War Room"
      Then the fan should see the created single choice proposal in the War Room
