Feature: War Room

  As a fan of the club
  I want to create a Position idea
  So that I can express my opinion and have it become an official club position

  Rule: Ideas

    @J06-TC01 @J20-TC03 @regression
    Scenario: Fan creates an idea and $200 is locked
      Given I login with storage state as fan "barcelonaFan_001"
      When I go to "User Profile"
      And I save the current "locked credit"
      And I go to "War Room"
      And I click button "New Idea"
      And I click button "Continue"
      And I select idea type "Position"
      And I fill in the idea form with data "positionIdea001":
      And I click button "Submit"
      And I click button "Agree"
      And I refresh the page
      Then the idea should appear in the "Ideas Stage"
      And the idea should have a countdown timer based on the selected "ideas stage" duration
      And the idea details should match the input data
      And I should not be able to edit the idea
      When I go to "User Profile"
      Then I expect that the locked credit is 200

    @J06-TC09 @regression
    Scenario: Fan creates an On-Field Decision idea and credits are locked
      Given I login with storage state as fan "barcelonaFan_003"
      When I go to "User Profile"
      And I save the current "locked credit"
      And I go to "War Room"
      And I click button "New Idea"
      And I click button "Continue"
      And I select idea type "On-Field Decision"
      And I fill in the idea form with data "decisionIdea001":
      And I click button "Submit"
      And I click button "Agree"
      And I refresh the page
      Then the idea should appear in the "Ideas Stage"
      And the idea should have a countdown timer based on the selected "ideas stage" duration
      And the idea details should match the input data
      And I should not be able to edit the idea
      When I go to "User Profile"
      Then I expect that the locked credit is 200

    @J06-TC01 @regression
    Scenario: Idea reaches like threshold, moves to Voting, and credits returned
      Given I login with storage state as fan "barcelonaFan_001"
      And I go to "User Profile"
      And I save the current "locked credit"
      And I save the current "available balance"
      And create single position proposals by user "barcelonaFan_001"
      When I go to "War Room"
      Then the idea should appear in the "Ideas Stage"

      When I login with storage state as fan "barcelonaFan_002"
      And I go to "War Room"
      And I like the created idea
      And I refresh the page
      Then the idea should appear in the "Voting Stage"

      When I login with storage state as fan "barcelonaFan_001"
      And I go to "User Profile"
      Then I expect that the locked credit returned to the saved amount

    @J06-TC01 @J07-TC06 @critical
    Scenario: Manager vetoes Idea in Management Portal and credits deducted
      Given I login with storage state as fan "barcelonaFan_001"
      And I go to "User Profile"
      And I save the current "locked credit"
      And I save the current "available balance"
      And create single position proposals by user "barcelonaFan_001"

      When I login with storage state as management "barcelonaMgmt_001"
      And I go to "Ideas"
      And I "Veto" this created idea in Management Portal
      And I input reason "Automation veto reason" in the veto reason field
      Then I should see the veto success message

      When I login with storage state as fan "barcelonaFan_001"
      And I go to "War Room"
      And I open the details of the created idea
      And I click "Accept Veto"
      And I go to "User Profile"
      Then I expect that the locked credit returned to the saved amount
      And I expect that the available balance reduced by the "Idea Deposit" amount

    @J06-TC03 @regression
    Scenario: Idea lapses after timer expires and credits deducted
      Given I login with storage state as fan "barcelonaFan_001"
      And I go to "User Profile"
      And I save the current "locked credit"
      And I save the current "available balance"
      And create single position proposals by user "barcelonaFan_001"
      When I go to "War Room"
      Then the idea should appear in the "Ideas Stage"
      And I wait for the idea timer to expire
      When I click "View All" in "Ideas Stage"
      And I click the "My Ideas" tab
      Then the idea status should be "Lapsed" in "Ideas Stage"
      When I go to "User Profile"
      Then I expect that the locked credit returned to the saved amount
      And I expect that the available balance reduced by the "Idea Deposit" amount

    @regression @Hold
    Scenario: Liking an idea: own idea restriction, one-time like, and no cost
      Given create single position proposals by user "barcelonaFan_001"

      When I login with storage state as fan "barcelonaFan_001"
      And I go to "User Profile"
      And I save the current "available balance"
      And I go to "War Room"
      And I like the created idea
      And I refresh the page
      Then I should not be able to like the created idea

      When I go to "User Profile"
      Then I expect that the available balance is the same as the saved amount

    @J03-TC02 @smoke
    Scenario: Guest restrictions verified before upgrade
      Given create single idea by user "barcelonaFan_001"
      And create single position proposals by user "barcelonaFan_001"
      And I login with storage state as fan "guestMember"
      When I go to "War Room"
      Then "War Room" page should load

      When I click button "New Idea"
      Then I should see the access restriction modal
      And I close the modal

      When I attempt to like an idea
      Then I should see the access restriction modal
      And I close the modal

      When like created proposals by user "barcelonaFan_002"
      And I go to "War Room"
      And I attempt to vote on a proposal
      Then I should see the access restriction modal
      And I close the modal

      When I go to "Backchat"
      Then "Backchat" page should load

      When I click button "New Locker Room"
      Then I should see the access restriction modal
      And I close the modal

      When I attempt to join the Fan Stadium discussion
      Then I should see the access restriction modal
      And I close the modal

      When I click on the first Live Locker Room
      Then I should see the access restriction modal
      And I close the modal


    @J06-TC05 @smoke
    Scenario: Unverified user cannot create ideas
      Given I login with storage state as fan "barcelonaFan_004"
      When I go to "War Room"
      And I click button "New Idea"
      Then I should see the become a member modal

    @J06-TC05 @regression
    Scenario: Unverified user cannot like ideas in War Room
      Given create single idea by user "barcelonaFan_001"
      And I login with storage state as fan "barcelonaFan_004"
      When I go to "War Room"
      And I attempt to like an idea
      Then I should see the become a member modal

    @J06-TC05 @regression
    Scenario: Unverified user cannot vote on proposals in War Room
      Given create single position proposals by user "barcelonaFan_001"
      And like created proposals by user "barcelonaFan_002"
      And I login with storage state as fan "barcelonaFan_004"
      When I go to "War Room"
      And I attempt to vote on a proposal
      Then I should see the become a member modal

    @J06-TC02 @smoke
    Scenario: Insufficient credits blocks idea creation
      Given I login with storage state as fan "barcelonaFan_006"
      When I go to "War Room"
      And I click button "New Idea"
      And I click button "Continue"
      And I select idea type "Position"
      And I fill in the idea form with data "insufficientCreditsIdea001":
      And I click button "Submit"

      And I click button "Agree"
      Then I should see the insufficient participation credits error popup
      And I click button "BACK"
      And I go to "User Profile"
      Then I expect that the available balance is less than 200

      When I go to "War Room"
      Then the idea should not appear in the "Ideas Stage"

    @J06-TC06 @regression
    Scenario: Post and View Comments on Idea
      Given I login with storage state as fan "barcelonaFan_001"
      And create single position proposals by user "barcelonaFan_001"
      When I open the details of the created idea
      And I type comment "Great idea!" in the idea detail
      And I submit the comment in the idea detail
      Then I should see the comment "Great idea!" in the idea detail
      And the comment "Great idea!" in the idea detail should show author and timestamp

      When I login with storage state as fan "barcelonaFan_002"
      And I go to "War Room"
      And I open the details of the created idea
      Then I should see the comment "Great idea!" in the idea detail

    @J10-TC03 @J06-TC04 @regression
    Scenario: Credit hold on scheduled idea creation and refund on cancellation
      Given I login with storage state as fan "barcelonaFan_002"
      When I go to "User Profile"
      And I save the current "available balance"
      And I save the current "locked credit"
      And I go to "War Room"
      And I click button "New Idea"
      And I click button "Continue"
      And I select idea type "Position"
      And I fill in the idea form with data "scheduledIdea001":
      And I click button "Submit"
      And I click button "Agree"
      Then I should see the message "YOUR IDEA IS POSTED!"
      When I go to "User Profile"
      Then I expect that the locked credit increased by the "Idea Deposit" amount
      When I go to "War Room"
      And I click "View All" in "Ideas Stage"
      And I refresh the page
      And I click the "My Ideas" tab
      Then the idea should appear in My Ideas with status "Scheduled"
      When I open the edit modal of the created idea
      And I cancel the scheduled idea
      Then the idea should not be visible in My Ideas
      And I go to "User Profile"
      Then I expect that the locked credit returned to the saved amount
      And I expect that the available balance is the same as the saved amount

    @regression
    Scenario: Member rejects manager veto hold and manager verifies updated idea status
      Given create single position proposals by user "barcelonaFan_002"

      When I login with storage state as management "barcelonaMgmt_001"
      And I go to "Ideas"
      And I "Veto" this created idea in Management Portal
      And I input reason "Policy Violation" in the veto reason field
      Then I should see the veto success message
      When I go to "Veto Holds"
      And I refresh the page
      Then the created idea should appear in Management Portal

      When I login with storage state as fan "barcelonaFan_002"
      And I go to "War Room"
      Then I should see idea cards with "VETO HOLD" badge
      When I open the details of the created idea
      And I click "Idea To Reject Veto"
      And I click "Post Idea"
      Then I should see the message "YOUR IDEA TO REJECT THE VETO IS POSTED"
      When I refresh the page
      Then the idea should appear in the "Ideas Stage"

      When I login with storage state as management "barcelonaMgmt_001"
      And I go to "Veto Holds"
      And I refresh the page
      And I select the "Appeals" tab in Management Portal
      Then the created idea should appear in Management Portal

    @J23-TC05 @J20-TC04 @regression
    Scenario: Verify idea and proposal percentage tracking based on API interactions
      # Step 1: Create Idea
      Given I login with storage state as fan "barcelonaFan_001"
      And create single position proposals by user "barcelonaFan_001"
      When I go to "War Room"
      And I open the details of the created idea
      Then I record the current percentage in the idea detail

      # Step 2: 1 Like (via API) triggers state transition to Proposal
      When like created proposals by user "barcelonaFan_002"
      And I go to "War Room"
      And I open the proposal in Vote Stage
      Then I record the current percentage in the proposal detail

      # Step 3: Reject (via API) triggers support percentage decrement
      When reject created proposals by user "barcelonaFan_007"
      And I go to "War Room"
      And I open the proposal in Vote Stage
      Then I expect the proposal support percentage to have decreased

  Rule: Proposals

    @J06-TC07 @regression
    Scenario: Comment on Proposal in Vote Stage
      Given I login with storage state as fan "barcelonaFan_001"
      And create single position proposals by user "barcelonaFan_001"
      And like created proposals by user "barcelonaFan_002"
      When I go to "War Room"
      Then the idea should appear in the "Voting Stage"

      When I open the proposal in Vote Stage
      And I type comment "I support this" in the idea detail
      And I submit the comment in the idea detail
      Then I should see the comment "I support this" and vote UI in the proposal detail

    # J06-TC08 combined: one idea used for empty input, spaces-only, long input, and guest comment validation (single worker, stable run).
    @J06-TC08
    Scenario: Comment edge cases — empty, spaces-only, long input, and guest restriction
      Given I login with storage state as fan "barcelonaFan_001"
      And create single position proposals by user "barcelonaFan_001"
      When I go to "War Room"
      Then the idea should appear in the "Ideas Stage"

      When I open the details of the created idea
      And the comment input is empty in the idea detail
      Then the send comment button should be disabled

      When I type a comment with only spaces in the idea detail
      Then the send comment button should be disabled

      When I post a comment with more than 5000 characters in the idea detail
      Then I should see the long comment error popup
      And I dismiss the error popup

      When I login with storage state as fan "guestMember"
      And I go to "War Room"
      And I open the details of the created idea
      And I type comment "Great idea!" in the idea detail
      And I submit the comment in the idea detail
      Then I should see the guest permission denied popup

    # J06-TC08: View All in Ideas Stage → My Ideas → open first idea from list (lapsed), validate comment restriction.
    @J06-TC08
    Scenario: Comment on existing lapsed idea is blocked
      Given I login with storage state as fan "barcelonaFan_001"
      When I go to "War Room"
      And I click "View All" in "Ideas Stage"
      And I click the "My Ideas" tab
      And I open the first lapsed idea in the list
      Then I should see that commenting is not allowed

    @J06-TC01 @J07-TC04 @critical @J07-TC01
    Scenario: Idea becomes Proposal, receives votes, then Ruled Out by Management
      Given I login with storage state as fan "barcelonaFan_001"
      When I go to "User Profile"
      And I save the current "locked credit"
      And create single position proposals by user "barcelonaFan_001"
      And like created proposals by user "barcelonaFan_002"

      When I login with storage state as fan "barcelonaFan_002"
      And I go to "War Room"
      Then the idea should appear in the "Voting Stage"
      And I should not be able to "Vote" on the created idea

      When I login with storage state as fan "barcelonaFan_006"
      And I go to "User Profile"
      And I save the current "available balance"
      And I go to "War Room"
      And I vote "Support" on the created idea
      And I refresh the page
      Then I should not be able to "Vote" on the created idea

      When I go to "User Profile"
      Then I expect that the available balance reduced by the "Vote Deposit" amount

      When I login with storage state as fan "barcelonaFan_001"
      And I go to "User Profile"
      Then I expect that the locked credit returned to the saved amount

      When I go to "War Room"
      And I wait for the proposal timer to expire
      And I refresh the page
      Then the idea status should be "Approved" in Results Stage

      When I login with storage state as management "barcelonaMgmt_001"
      And I go to "Proposals"
      And I select the "Approved" tab in Management Portal
      And I "Rule out" this created proposal in Management Portal
      And I input reason "No longer aligned with strategy" in the rule out reason field
      Then I should see the action success toast "RULED OUT"

      When I login with storage state as fan "barcelonaFan_001"
      And I go to "War Room"
      Then the idea status should be "Ruled Out" in Actions Stage

    @J06-TC01 @J07-TC04 @J22-TC01 @critical
    Scenario: Idea becomes Proposal, receives votes, then Published by Management
      Given I login with storage state as fan "barcelonaFan_001"
      And create single position proposals by user "barcelonaFan_001"
      And like created proposals by user "barcelonaFan_002"
      And vote created proposals by user "barcelonaFan_006"

      When I login with storage state as fan "barcelonaFan_001"
      When I go to "War Room"
      And I wait for the proposal timer to expire
      And I refresh the page
      Then the idea status should be "Approved" in Results Stage

      When I login with storage state as management "barcelonaMgmt_001"
      And I go to "Proposals"
      And I select the "Approved" tab in Management Portal
      And I open the details of the created proposal in Management Portal
      And I click "Publish it!"
      And I click "Yes"
      Then I should see the action success toast "PUBLISH IT!"

      When I login with storage state as fan "barcelonaFan_001"
      And I go to "War Room"
      Then the idea status should be "Publish it!" in Actions Stage

    @J06-TC03 @J07-TC05 @regression
    Scenario: Proposal is automatically rejected if voting threshold not met
      Given create single position proposals by user "barcelonaFan_001"
      And like created proposals by user "barcelonaFan_002"

      When I login with storage state as fan "barcelonaFan_006"
      And I go to "War Room"
      And I vote "Reject" on the created idea
      And I login with storage state as fan "barcelonaFan_007"
      And I go to "War Room"
      And I vote "Reject" on the created idea

      And I wait for the proposal timer to expire
      And I refresh the page
      Then the idea status should be "Rejected" in Results Stage

    @J07-TC06 @J23-TC07 @critical
    Scenario: Manager vetoes Proposal during Voting stage
      Given create single position proposals by user "barcelonaFan_001"
      And like created proposals by user "barcelonaFan_002"

      When I login with storage state as management "barcelonaMgmt_001"
      And I go to "Proposals"
      And I "Veto" this created idea in Management Portal
      And I input reason "Policy Violation" in the veto reason field
      Then I should see the veto success message

      When I login with storage state as fan "barcelonaFan_001"
      And I go to "War Room"
      Then I should see idea cards with "VETO HOLD" badge

      When I open the details of the created idea
      And I click "Accept Veto"
      And I refresh the page
      Then the idea status should be "Vetoed" in Results Stage

    @J07-TC06 @J23-TC07 @critical
    Scenario: Fan rejects veto and reposts the idea
      Given create single position proposals by user "barcelonaFan_001"
      And like created proposals by user "barcelonaFan_002"

      When I login with storage state as management "barcelonaMgmt_001"
      And I go to "Proposals"
      And I "Veto" this created idea in Management Portal
      And I input reason "Policy Violation" in the veto reason field
      Then I should see the veto success message

      When I login with storage state as fan "barcelonaFan_001"
      And I go to "War Room"
      And I should see idea cards with "VETO HOLD" badge
      And I open the details of the created idea
      And I click "Idea To Reject Veto"
      And I click "Post Idea"
      Then I should see the message "YOUR IDEA TO REJECT THE VETO IS POSTED"

      When I refresh the page
      Then the idea should appear in the "Ideas Stage"

    @J08-TC03 @regression
    Scenario: Create and Edit scheduled proposal without data loss
      Given I login with storage state as fan "barcelonaFan_002"
      When I go to "War Room"
      And I click button "New Idea"
      And I click button "Continue"
      And I select idea type "Position"
      And I fill in the idea form with data "scheduledIdea001":
      And I click button "Submit"
      And I click button "Agree"
      Then I should see the message "YOUR IDEA IS POSTED!"
      When I refresh the page
      And I click "View All" in "Ideas Stage"
      And I refresh the page
      And I click the "My Ideas" tab
      Then the idea should appear in My Ideas with status "Scheduled"
      When I update the proposal title to "Updated Title" and description to "Updated Description"
      And I click button "Save changes"
      Then I should see the message "CHANGES SAVED!"
      When I refresh the page
      And I click the "My Ideas" tab
      And I open the edit modal of the created idea
      Then the idea info in the edit modal should match the updated data

    @smoke
    Scenario: Member only sees their own ideas in My Ideas, not manager's scheduled proposals

      # ── Manager creates a scheduled club proposal with 5 options ─────────────
      Given I login with storage state as management "barcelonaMgmt_001"
      When I go to "Club Proposals"
      And I click button "New Proposal"
      And I select "Multiple options" as the voting type
      And I fill in the club proposal title and description
      And I add 5 options with images to the club proposal
      And I set the club proposal voting duration to 5 minutes
      And I set the club proposal scheduled time to 30 minutes from now
      And I submit the club proposal
      Then the club proposal should appear with a scheduled indicator
      And I save the club proposal title as the manager proposal

      # ── Member creates their own idea ─────────────────────────────────────────
      When I login with storage state as fan "barcelonaFan_002"
      And I go to "War Room"
      And I click button "New Idea"
      And I click button "Continue"
      And I select idea type "Position"
      And I fill in the idea form with data "scheduledIdea001":
      And I click button "Submit"
      And I click button "Agree"
      Then I should see the message "YOUR IDEA IS POSTED!"

      # ── Verify My Ideas only shows member's own idea ──────────────────────────
      When I click "View All" in "Ideas Stage"
      And I refresh the page
      And I click the "My Ideas" tab
      Then the idea should appear in My Ideas with status "Scheduled"
      And the manager proposal should not be visible in My Ideas

  Rule: Management and members can view outcomes and action items of proposals

    @J23-TC06 @regression
    Scenario: Results & Actions — View Outcomes
      Given I login with storage state as fan "barcelonaFan_001"
      When I go to "War Room"
      And I click "View All" in "Results Stage"

      # Test filtering in Results tab
      Then I filter ideas by "Approved"
      And all visible proposals should have the "Approved" status
      When I filter ideas by "Rejected"
      Then all visible proposals should have the "Rejected" status

      # Test filtering in Actions tab
      When I click the "Actions" tab
      Then I filter ideas by "Ruled Out"
      And all visible proposals should have the "Ruled Out" status

  Rule: Real-time WebSocket Updates

    @J18-TC01 @regression
    Scenario: Verify WebSocket proposal events propagate in real-time
      Given I login with storage state as fan "barcelonaFan_007"
      And I go to "War Room"
      And I click "View All" in "Ideas Stage"
      When create single position proposals by user "barcelonaFan_001"
      Then the idea should dynamically appear in the Ideas view without refreshing
      When like created proposals by user "barcelonaFan_002"
      Then the idea should dynamically transition to the Voting stage without refreshing
