Feature: Sign In Authentication

  Background:
    Given I am on the Sign In page

  @J05-TC01 @regression @smoke @critical
  Scenario: Verify user can sign in successfully with valid credentials
    When I enter valid email and password
    And I check the consent checkbox
    And I click button "Sign In"
    Then I should be logged in successfully

  @regression
  Scenario Outline: Verify error messages for invalid sign in attempts, email "<email>" and password "<password>"
    When I enter email "<email>" and password "<password>"
    And I check the consent checkbox
    And I click button "Sign In"
    Then I should see an error message "<error>"

    Examples:
      | email              | password  | error                   |
      | uyen@praxis-au.com | WrongPass!| Wrong email or password |
      |                    | Abcd1234! | Please enter your email |

  @regression
  Scenario: Verify Remember Me keeps user logged in
    When I enter valid email and password
    And I check request 'Remember Me'
    And I check the consent checkbox
    And I click button "Sign In"
    Then I should remain logged in after refresh

  @regression @critical
  Scenario: Verify sign in is blocked when consent checkbox is not checked
    When I enter valid email and password
    And I do not check the consent checkbox
    And I click button "Sign In"
    Then I should see a consent validation error

  @regression
  Scenario: Verify user can navigate to Forgot Password page from Sign In
    When I click the forgot password link
    Then I should be navigated to the Forgot Password page

  Rule: Multi-Session Concurrency

    @J05-TC12 @regression
    Scenario: Same Account Logged In on Two Browsers
      Given I open two separate browser sessions for "barcelonaFan_001"
      When I login simultaneously in Browser A and Browser B
      Then I verify both sessions have valid JWTs
      When I log out on Browser A
      Then I verify the session state on Browser B
