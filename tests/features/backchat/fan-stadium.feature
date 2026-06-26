@backchat @fan-stadium
Feature: Fan Stadium

  @J09-TC01 @regression
  Scenario: Verify logged-in member can create a new post and it appears at end of stream
    Given I login with storage state as fan "barcelonaFan_001"
    When I go to "Backchat"
    And I attempt to join the Fan Stadium discussion
    Then I should see the chat input field
    When I send a message "Test post C495" to Fan Stadium
    Then I should see "Test post C495" at the end of the stream
    When I refresh the page
    And I go to "Backchat"
    And I attempt to join the Fan Stadium discussion
    Then I should see "Test post C495" in the Fan Stadium stream
    When I send a message "" to Fan Stadium
    Then I should not see "" at the end of the stream

  #  @J09-TC07 @regression
  #  Scenario: Verify duplicate submission (double-click) creates only one post
  #    Given I login with storage state as fan "barcelonaFan_001"
  #    When I go to "Backchat"
  #    And I attempt to join the Fan Stadium discussion
  #    Then I should see the chat input field
  #    When I double-click to send a message "Test duplicate C501" to Fan Stadium
  #    Then I should see "Test duplicate C501" only once in the Fan Stadium stream

  @J09-TC01 @regression
  Scenario: Verify post order remains strictly chronological under concurrent posting
    Given I login with storage state as fan "barcelonaFan_001"
    When I go to "Backchat"
    And I attempt to join the Fan Stadium discussion
    Then I should see the chat input field
    When I send a message "Fan post 1" to Fan Stadium
    And I login with storage state as management "barcelonaMgmt_001"
    And I go to "Backchat"
    And I attempt to join the Fan Stadium discussion
    And I send a manager message "Manager post" to Fan Stadium
    And I login with storage state as fan "barcelonaFan_002"
    And I go to "Backchat"
    And I attempt to join the Fan Stadium discussion
    And I send a message "Fan post 2" to Fan Stadium
    Then I should see the following messages in chronological order:
      | message      |
      | Fan post 1   |
      | Manager post |
      | Fan post 2   |

  #  @J09-TC04 @regression
  #  Scenario: Verify hate speech is rejected and not visible in stream
  #    Given I login with storage state as fan "barcelonaFan_003"
  #    And I go to "Backchat"
  #    And I attempt to join the Fan Stadium discussion
  #    When I send a message "Hate speech message" to Fan Stadium
  #    And I login with storage state as fan "barcelonaFan_002"
  #    And I go to "Backchat"
  #    And I attempt to join the Fan Stadium discussion
  #    And I report the message "Hate speech message" as "Harassment"
  #    And I login with storage state as fan "barcelonaFan_003"
  #    And I go to "Backchat"
  #    And I attempt to join the Fan Stadium discussion
  #    Then I should see the message removal placeholder for "Hate speech message"

  @J09-TC05 @smoke @issue=RBS-832
  Scenario: Verify fan can send a message in Fan Stadium during a live match
    Given I login with storage state as management "barcelonaMgmt_001"
    When I go to "Matches"
    And I click button "Add a match"
    Then "NEW MATCH" should be visible
    And I fill the match details with:
      | matchDate   | today  |
      | selectTeam  | first  |
      | location    | emi    |
      | startOffset | 2      |
      | endOffset   | 3      |
      | prize1      | first  |
      | date1       | today  |
      | date2       | 7 days |
      | prize2      | first  |
    Then I verify it moves to "Live" list within 4 minutes
    Given I login with storage state as fan "barcelonaFan_001"
    When I go to "Matches"
    Then I should see a live match
    When I go to "Backchat"
    And I attempt to join the Fan Stadium discussion
    Then I should see the chat input field
    When I send a message "Live match fan message" to Fan Stadium
    Then I should see "Live match fan message" at the end of the stream
