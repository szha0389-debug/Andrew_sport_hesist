Feature: User Profile

  Rule: Profile
    Background:
      Given I login with storage state as fan "barcelonaFan_001"
      When I navigate to User Profile

    @J14-TC01 @critical @smoke
    Scenario: Verify profile data is displayed correctly
      Then Profile shows correct name, reputation, status, and credits

    @J14-TC01 @regression
    Scenario: Verify profile sections and buttons are displayed correctly
      Then I should see the "Purchase Credit" button
      And I should see the following profile sections:
        | HALL OF FAME        |
        | CREDIT TRANSACTIONS |
        | ACCOUNT SETTINGS    |
        | CURRENT TEAM        |
        | ACHIEVEMENTS        |
        | CHILD ACCOUNT       |
        | LOG OUT             |

    @J14-TC01 @regression
    Scenario Outline: Verify correct section content is displayed
      When I click section "<section>"
      Then The "<section>" content should be displayed correctly

      Examples:
        | section             |
        | HALL OF FAME        |
        | CREDIT TRANSACTIONS |
        | ACCOUNT SETTINGS    |
        | CURRENT TEAM        |
        | ACHIEVEMENTS        |
        | CHILD ACCOUNT       |
        | LOG OUT             |

    # Have an issue here, will take a look soon
  Rule: Credits
    Background:
      Given I login with storage state as fan "barcelonaFan_001"
      When I navigate to User Profile

    @J10-TC01 @regression
    Scenario: Verify user can purchase credits
      When I click "Purchase Credit" button
      And I enter credit amount "5"
      And I click "Purchase" button
      Then I should see success message for "5" credits

    @J10-TC01 @critical
    Scenario: Verify purchase is blocked for invalid credit amount
      When I click "Purchase Credit" button
      And I enter credit amount "0"
      Then The "Purchase" button should be disabled

    @J10-TC01 @regression
    Scenario: Verify user can cancel purchase
      When I click "Purchase Credit" button
      And I click "CANCEL" button
      Then The Purchase Credit modal should be closed

  Rule: Hall Of Fame
    Background:
      Given I login with storage state as fan "barcelonaFan_001"
      When I navigate to User Profile

    @J11-TC02 @regression
    Scenario: Verify user can select category from Hall of Fame dropdown
      When I click tab "Hall of Fame"
      And I select any options from Hall of Fame dropdowns
      Then The leaderboard should be updated

  Rule: Credit Transactions
    Background:
      Given I login with storage state as fan "barcelonaFan_001"
      When I navigate to User Profile

    @J14-TC05 @critical
    Scenario: Verify credit balance matches Profile screen
      Given I note my current credit balance
      When I click tab "Credit Transactions"
      Then The displayed credits in transactions should match my profile balance

    @J10-TC02 @regression @issue=RBS-418
    Scenario: Verify user can turn Auto Top-up on and off
      # 1. Test with User 1 (Locked > 0)
      When I click tab "Credit Transactions"
      And I verify locked credits are "> 0"
      And I note the current Auto Top-up state
      When I toggle Auto Top-up switch
      Then I should see a "success" message
      And The Auto Top-up state should be "toggled"

      # 2. Test with User 2 (Locked = 0)
      When I switch to account "barcelonaFan_006"
      And I navigate to User Profile
      And I click tab "Credit Transactions"
      And I verify locked credits are "= 0"
      And I note the current Auto Top-up state
      And I note my current credit balance
      When I toggle Auto Top-up switch
      Then I should see a "fail" message
      And The Auto Top-up state should be "unchanged"
      When I close the popup message
      Then The available credits should be unchanged

    # Have an issue here, will take a look soon
    @J10-TC01 @J14-TC05 @regression
    Scenario: Verify user can purchase credits from Credit Transactions popup
      When I click tab "Credit Transactions"
      And I click "Purchase Credit" button
      And I enter credit amount "5"
      And I click "Purchase" button
      Then I should see success message for "5" credits

    @J14-TC05 @regression
    Scenario: Verify credit transaction records are displayed correctly
      When I click tab "Credit Transactions"
      Then Transaction shows correct date and deducted amount

    @J14-TC05 @regression
    Scenario Outline: Verify Credit Transactions filter works correctly
      When I click tab "Credit Transactions"
      And I apply filter "<filterName>"
      Then The list should show only "<expectedType>" transactions

      Examples:
        | filterName   | expectedType   |
        | Credit added | refund,deposit |
        | Credit spent | deduct,spent   |
        | Deposits     | hold           |

    @J14-TC05 @regression
    Scenario: Verify Total Spend value is correct
      When I click tab "Credit Transactions"
      Then The "Total Spend" value should be calculated correctly

    @regression
    Scenario: Verify credit transaction type filters are available
      When I click tab "Credit Transactions"
      And I open the credit transaction filter
      Then I should see the following credit transaction type filters:
        | Credit added |
        | Credit spent |
        | Deposits     |

    @J19-TC03 @regression
    Scenario: Validate payment deposit endpoint constraints
      # Overriding background account specifically for API security test constraints
      Given I login with storage state as fan "barcelonaFan_007"
      When I attempt to deposit "-50" credits via API
      Then the payment API should reject the request with validation error
      When I attempt to deposit "999999999" credits via API
      Then the payment API should reject the request with validation error
      When I send 20 rapid deposit requests for "1" credit via API
      Then the payment API should rate limit the subsequent requests with 429

  Rule: Current Team
    Background:
      Given I login with storage state as fan "barcelonaFan_007"
      When I navigate to User Profile

    @J15-TC01 @regression
    Scenario: Verify switching team persists across refresh but resets after logout
      When I click tab "Current Team"
      And I switch to a different team
      Then The team selection should persist after refresh
      When I log out
      And I login with storage state as fan "barcelonaFan_007"
      When I navigate to User Profile
      Then The team selection should persist after logout

    @J15-TC02 @J15-TC03 @regression @J03-TC03
    Scenario: Verify user can add and remove clubs
      When I click tab "Current Team"
      And I open the "ADD OR REMOVE CLUBS" drawer
      And I add "Bayern Munich" as a new club
      And I click tab "Current Team"
      Then The new club should be displayed in the list
      When I remove the added club
      Then The club should be removed from the list

    @J15-TC04 @regression
    Scenario: Verify user cannot add a club they are already a member of
      When I click tab "Current Team"
      And I open the "ADD OR REMOVE CLUBS" drawer
      And I attempt to add an already joined club "Barcelona"
      Then I should see the "User already exists" error message

    @J14-TC01 @critical
    Scenario: Verify switching club does not change available credits
      When I check my available credits
      And I click tab "Current Team"
      And I switch to a different team
      Then The available credits should remain unchanged

    # Have an issue here, will take a look soon
  Rule: Guest club management
    # RBS-479 / J01-TC03
    @J01-TC03 @regression
    Scenario: Guest adds new club then removes it for repeatability
      Given I login with storage state as fan "guestMember"
      When I go to "War Room"
      Then the club name on War Room should be "Barcelona"

      When I go to "User Profile"
      And I click tab "Current Team"
      And I open the "ADD OR REMOVE CLUBS" drawer
      And I add "Bayern Munich" as a new club

      When I select the club "Bayern Munich" in Current Team
      And I go to "War Room"
      Then the club name on War Room should be "Bayern Munich"

      When I go to "User Profile"
      And I click tab "Current Team"
      And I select the club "Barcelona" in Current Team
      And I open the "ADD OR REMOVE CLUBS" drawer
      And I remove the added club
      And I go to "War Room"
      Then the club name on War Room should be "Barcelona"

  Rule: Club registration limit
    # RBS-487 / J02-TC04: With 3 clubs in a league there is no 4th-club picker — ADD CLUB immediately shows the limit modal.
    @J02-TC04 @regression
    Scenario: Fourth club in same league is blocked with access limit message
      Given I login with storage state as fan "riya_member_3clubs"
      When I navigate to User Profile
      And I click tab "Current Team"
      And I open the "ADD OR REMOVE CLUBS" drawer
      When I click ADD CLUB after already having three clubs in that league
      Then I should see the club access limit for league message

  Rule: Child Account
    @J04-TC03 @regression
    Scenario: Verify child account cannot access Billing / Credits / Auto Top-up
      Given I login with storage state as fan "childAccount_001"
      When I navigate to User Profile
      Then I should not see button "PURCHASE CREDIT"
      When I click tab "Credit Transactions"
      Then I should not see button "PURCHASE CREDIT"
      And I should not see "auto top-up"
      When I close the drawer
      And I click tab "Account Settings"
      Then I should not see "BILLING"

    # Have an issue here, will take a look soon
    @J04-TC01 @regression
    Scenario: Verify parent can view list child account
      Given I login with storage state as fan "barcelonaFan_001"
      When I navigate to User Profile
      And I click tab "Child Account"
      Then The child account list should be displayed correctly

    # Have an issue here, will take a look soon
    @J04-TC01 @critical
    Scenario: Verify user can add child account via registration flow
      Given I login with storage state as fan "barcelonaFan_001"
      When I navigate to User Profile
      And I click tab "Child Account"
      And I click button "Add child account"
      Then I should see "Choose your child's pathway"
      When I click button "Become a Guest"
      And I complete the child registration form
      And I close the drawer
      And I click tab "Child Account"
      Then Child account should be in the list

    @J04-TC01 @regression
    Scenario: Verify child account can login and is labeled correctly
      Given I login with storage state as fan "childAccount_001"
      When I navigate to User Profile
      And I click tab "Account Settings"
      Then Account is marked as Child Account

    @RBS-494 @regression
    Scenario: Add existing child to second club without ID re-check
      Given I login with storage state as fan "brucewayne5"
      When I navigate to User Profile
      And I click tab "Child Account"
      And I click on the first existing child account
      And I add "Bayern Munich" as a new club
      Then The new club should be visible in the child club drawer
      When I remove the added club from the child account
      Then The club should be removed from the child account

  Rule: Login History
    Background:
      Given I login with storage state as fan "barcelonaFan_001"
      When I navigate to User Profile

    @J14-TC04 @regression
    Scenario: Verify user can view login history
      When I click tab "Account Settings"
      And I navigate to login history section
      Then I should see the login history list with device, IP, location, and timestamp
