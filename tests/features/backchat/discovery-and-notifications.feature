@backchat @discovery-and-notifications
Feature: Discovery and Notifications

  @J09-TC01 @regression
  Scenario: Verify search, sort, filter results update after room state change
    Given I login with storage state as fan "barcelonaFan_001"
    When I go to Backchat and capture the live rooms API response
    And I search for an existing live room from the API capture
    Then the search API response should only contain rooms matching the searched topic
    And the UI should display exactly the rooms returned by the search API
    When I cleared the search bar
    And I filter live locker rooms by "OPEN rooms only"
    Then the filter API response should only contain "open" rooms
    And the UI should only display "open" rooms
    When I sort live locker rooms by "most popular"
    Then the UI should display rooms sorted by audience count

  @J18-TC03 @regression
  Scenario: Verify invitation sent when host invites user
    Given I login with storage state as fan "barcelonaFan_002"
    And I close all active rooms hosted by "barcelonaFan_002" via API
    When I go to "Backchat"
    And I login with storage state as fan "barcelonaFan_001"
    And I go to "Backchat"
    And I click button "NEW LOCKER ROOM"
    And I fill in the following Locker Room details:
      | topic    | Invitation Test |
      | roomType | open            |
    And I invite the member "barcelonaFan_002" to the room
    And I click button "CREATE ROOM & SEND INVITES"
    Then I should see the "Room created!" modal in Backchat
    When I switch to account "barcelonaFan_002"
    Then I should see the invitation notification for a live room
    When I click on the invitation notification
    Then I should see the invitation popup with room topic "Invitation Test"

    # Teardown: Host deletes the room
    When I login with storage state as fan "barcelonaFan_001"
    And I go to "Backchat"
    And I click the room topic "Invitation Test" in the Live section
    And I click "✌🏽 Leave quietly"
    And I wait for "Leaving without a replacement host closes the room."
    And I click button "Leave & close"
    Then I should not see the room topic "Invitation Test" in the Live section

  @J13-TC02 @regression @issue=RBS-829
  Scenario: Verify reminder notification when room transitions to live
    Given I login with storage state as fan "barcelonaFan_001"
    And I close all active rooms hosted by "barcelonaFan_001" via API
    When I go to "Backchat"
    And I click button "NEW LOCKER ROOM"
    And I schedule a new Locker Room for 2 minutes from now:
      | topic    | Auto Upcoming Room |
      | roomType | open               |
    And I click button "CREATE ROOM & SEND INVITES"
    Then I should see the "Room created!" modal in Backchat
    When I click button "Okay"
    Then I should see the room topic "Auto Upcoming Room" in the Upcoming section
    And I should see the reminder notification that the room has moved to live

    # Teardown: Host deletes the room
    When I login with storage state as fan "barcelonaFan_001"
    And I go to "Backchat"
    And I click the room topic "Auto Upcoming Room" in the Live section
    And I click "✌🏽 Leave quietly"
    And I wait for "Leaving without a replacement host closes the room."
    And I click button "Leave & close"
    Then I should not see the room topic "Auto Upcoming Room" in the Live section

  @J13-TC02 @regression
  Scenario: Verify reminder not sent if room cancelled
    Given I login with storage state as fan "barcelonaFan_001"
    And I close all active rooms hosted by "barcelonaFan_001" via API
    When I go to "Backchat"
    And I click button "NEW LOCKER ROOM"
    And I schedule a new Locker Room for 2 minutes from now:
      | topic    | Auto Upcoming Room |
      | roomType | open               |
    And I click button "CREATE ROOM & SEND INVITES"
    Then I should see the "Room created!" modal in Backchat
    When I click button "Okay"
    Then I should see the room topic "Auto Upcoming Room" in the Upcoming section
    When I click the room topic "Auto Upcoming Room" in the Upcoming section
    And I click button "edit room detail"
    And I click button "Delete Room"
    Then I should see the "Delete this room?" modal in Backchat
    When I click the "Delete" button in the modal
    Then I should not see the reminder notification that the room has moved to live in the next 2 minutes
