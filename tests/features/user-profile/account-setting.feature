Feature: Account Settings

  Background:
    Given I login with storage state as fan "barcelonaFan_001"
    When I navigate to User Profile
    And I click tab "Account Settings"

  @J14-TC01 @regression
  Scenario: Verify user can toggle notifications on and off
    And I open Notifications settings
    And I note the current notification state
    And I toggle notification
    When I click button "Save changes"
    Then I should see success popup
    When I reload the page
    And I click tab "Account Settings"
    And I open Notifications settings
    Then The notification state should be toggled

  # TODO: C224 unable to implement due to the bug ID RBS-450

  @J10-TC01 @regression
  Scenario: Verify payment cards are displayed correctly
    When I open Billing settings
    Then The payment cards should be displayed correctly

  @J10-TC01 @regression
  Scenario: Verify Add More button opens add card popup
    When I open Billing settings
    And I click button "Add More"
    Then I should see "ADD PAYMENT METHOD"

  @J02-TC02 @regression
  Scenario Outline: Verify validation error for unsupported card
    When I open Billing settings
    And I click button "Add More"
    And I add payment card with number "<number>", expiry "<expiry>", cvc "<cvc>"
    And I click card Add button
    Then I should see error code "<error_code>" and decline code "<decline_code>" from API confirm
    And I should see "OOPs! Payment method was.*not accepted"

    Examples:
      | scenario           | number              | expiry | cvc | error_code       | decline_code           |
      | Generic Decline    | 4000 0000 0000 0002 | 12/34  | 123 | card_declined    | generic_decline        |
      | Insufficient Funds | 4000 0000 0000 9995 | 12/34  | 123 | card_declined    | insufficient_funds     |
      | Lost Card          | 4000 0000 0000 9987 | 12/34  | 123 | card_declined    | lost_card              |
      | Stolen Card        | 4000 0000 0000 9979 | 12/34  | 123 | card_declined    | stolen_card            |
      | Expired Card       | 4000 0000 0000 0069 | 12/34  | 123 | expired_card     |                        |
      | Incorrect CVC      | 4000 0000 0000 0127 | 12/34  | 123 | incorrect_cvc    |                        |
      | Processing Error   | 4000 0000 0000 0119 | 12/34  | 123 | processing_error |                        |
      | Velocity Exceeded  | 4000 0000 0000 6975 | 12/34  | 123 | card_declined    | card_velocity_exceeded |

  @J10-TC02 @regression
  Scenario: Auto Top-Up at Zero Balance
    Given I login with storage state as fan "barcelonaFan_007"
    When I navigate to User Profile
    And I click tab "Account Settings"
    And I open Billing settings
    And I set auto top-up amount to "50" credits
    And I click button "Save changes"
    When I navigate to User Profile
    And I click tab "Credit Transactions"
    And I ensure auto top-up is enabled
    And I ensure enough credits to create an idea
    And create single position proposals by user "barcelonaFan_007"
    When I wait for auto top-up to complete
    Then the available balance should match the auto top-up amount

  @J10-TC05 @regression
  Scenario: Purchase credits
    And I open Billing settings
    And I ensure card with last 4 digits "4242" is available
    And I refresh the page
    And I purchase "200" credits
    Then I should see success notification
    And My credit balance should be increased by "200"

  @J10-TC05 @regression
  Scenario: Verify user can cycle and manage payment cards
    When I open Billing settings
    And I ensure the account has at least two payment cards
    And I remove the non-default payment card
    And I add a new payment card to cycle the methods

  Rule: Change password

    @J05-TC08 @regression
    Scenario: Verify user can change password
      Given I login with storage state as fan "changepwd_account"
      When I navigate to User Profile
      And I click tab "Account Settings"
      And I click the Change password button
      And I enter the current password for "changepwd_account"
      And I enter a new dynamically generated password
      Then I should see the account settings password update success toast
      And I synchronize the new password for "changepwd_account" into the test accounts registry
      When I log out
      When I login with the newly generated password for "changepwd_account"
      Then I should be logged in successfully

  Rule: Two-Factor Authentication (2FA) Security

    @J05-TC10 @J05-TC11 @J05-TC09 @J05-TC03 @regression
    Scenario: Verify end-to-end 2FA lifecycle including validation of invalid OTP challenges
      # 1. Start with normal login (No 2FA) and Enable 2FA
      Given I clear all storage states
      And I perform a fresh login as "securityAccount"
      When I navigate to User Profile
      And I click tab "Account Settings"
      And I open Security settings
      And I enable Two-Factor Authentication
      Then I log out

      # 2. Challenge with 2FA
      When I perform a 2FA login as "securityAccount" with invalid code first
      And I navigate to User Profile
      And I click tab "Account Settings"
      And I open Security settings

      # 3. Disable 2FA
      And I disable Two-Factor Authentication
      Then I log out

      # 4. Final verify no 2FA required
      When I perform a fresh login as "securityAccount"
      Then I should be navigated to the Dashboard
