Feature: Match Lifecycle
  As a manager or fan
  I want to be able to create, view, and finalize a match
  So that the match goes through the correct lifecycle (Upcoming -> Live -> Finished)

  @J11-TC01 @J23-TC08 @issue=RBS-832
  Scenario: Verify match lifecycle follows correct state sequence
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
    When I login with storage state as fan "barcelonaFan_001"
    And I go to "Matches"
    Then I should see the newly created match in the "Upcoming" list
    And I verify it moves to "Live" list within 2 minutes
    When I wait 1 minutes
    And I reload the page
    Then I should see the match in the "Finished" list with status "PENDING"
    When I login with storage state as management "barcelonaMgmt_001"
    And I go to "Matches"
    When I click the "ADD FINAL SCORES" button
    And I fill the score "2" and "1" and click Done
    When I login with storage state as fan "barcelonaFan_001"
    And I go to "Matches"
    Then I should see the match in the "Finished" list with status "FINISHED"
