Feature: Manager API Security

  @J19-TC08 @regression
  Scenario: Manager login with invalid credentials is rejected
    Given I have a manager API client
    When I attempt manager login with email "invalid-manager@sportsheist.test" and password "WrongPassword1!"
    Then the response should not be successful
