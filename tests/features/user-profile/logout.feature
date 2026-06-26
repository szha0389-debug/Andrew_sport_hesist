Feature: User Logout

  @J05-TC06 @regression @smoke @critical
  Scenario: Verify user can logout successfully
    Given I login with storage state as fan "barcelonaFan_001"
    When I navigate to User Profile
    And I click tab "Log out"
    Then I am logged out
    When I try accessing protected page
    Then access is denied and I remain logged out
