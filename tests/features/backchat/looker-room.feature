@backchat @looker-room
Feature: Looker Room

  @J09-TC01 @J09-TC03 @J09-TC09 @J09-TC11 @regression
  Scenario: Verify member can create Open Room
    Given I login with storage state as fan "barcelonaFan_001"
    And I close all active rooms hosted by "barcelonaFan_001" via API
    When I go to "Backchat"
    And I click button "NEW LOCKER ROOM"
    And I fill in the following Locker Room details:
      | topic    |      |
      | roomType | open |
    And I click button "CREATE ROOM & SEND INVITES"
    Then I should see the error message "Please enter topic"
    When I fill in the following Locker Room details:
      | topic    | Auto Open Room |
      | roomType | open           |
    And I click button "CREATE ROOM & SEND INVITES"
    Then I should see the "Room created!" modal in Backchat
    And I should see the newly created room topic in the success modal
    And I click button "Okay"
    And I click the room topic "Auto Open Room" in the Live section
    Then I should see exactly 1 host in the room
    # C518: Verify member joins Open Room instantly as audience
    When I login with storage state as fan "barcelonaFan_002"
    And I go to "Backchat"
    And I click the room topic "Auto Open Room" in the Live section
    And I should see exactly 1 host in the room
    And I should see exactly 1 audience in the room
    Then I should not see the mic button
    When I close the room chat
    Then I should see the room topic "Auto Open Room" has 2 total users in the Live section
    When I click the room topic "Auto Open Room" in the Live section

    # Host invites fan to speak
    When I login with storage state as fan "barcelonaFan_001"
    And I go to "Backchat"
    And I click the room topic "Auto Open Room" in the Live section
    And I invite the audience member "barcelonaFan_002" to speak

    # Fan accepts invitation and verifies mic
    When I login with storage state as fan "barcelonaFan_002"
    Then I should see the message "Account invites you to speak. Do you accept?"
    And I click button "Yes"
    Then I should see the mic button

    # Host mutes the fan
    When I login with storage state as fan "barcelonaFan_001"
    And I mute the member "barcelonaFan_002"

    # Fan verifies mic is gone
    When I login with storage state as fan "barcelonaFan_002"
    Then I should not see the mic button

    # Teardown: Host deletes the room
    When I login with storage state as fan "barcelonaFan_001"
    And I go to "Backchat"
    And I click the room topic "Auto Open Room" in the Live section
    And I click "✌🏽 Leave quietly"
    And I wait for "Leaving without a replacement host closes the room."
    And I click button "Leave & close"
    Then I should not see the room topic "Auto Open Room" in the Live section

    # Verify the room is also deleted for the fan
    When I login with storage state as fan "barcelonaFan_002"
    And I go to "Backchat"
    Then I should not see the room topic "Auto Open Room" in the Live section

  @J09-TC02 @regression
  Scenario: Verify member can create Locked Room
    Given I login with storage state as fan "barcelonaFan_001"
    And I close all active rooms hosted by "barcelonaFan_001" via API
    When I go to "Backchat"
    And I click button "NEW LOCKER ROOM"
    When I fill in the following Locker Room details:
      | topic    | Auto Locked Room |
      | roomType | locked           |
    And I click button "CREATE ROOM & SEND INVITES"
    Then I should see the "Room created!" modal in Backchat
    And I should see the newly created room topic in the success modal
    And I click button "Okay"
    # Verify member can send knock request to Locked Room
    When I login with storage state as fan "barcelonaFan_002"
    And I go to "Backchat"
    And I click the room topic "Auto Locked Room" in the Live section
    And I click button "Knock"
    When I login with storage state as fan "barcelonaFan_006"
    And I go to "Backchat"
    And I click the room topic "Auto Locked Room" in the Live section
    And I click button "Knock"
    # Verify host receives knock request
    When I login with storage state as fan "barcelonaFan_001"
    And I go to "Backchat"
    And I click the room topic "Auto Locked Room" in the Live section
    And I click the audience icon to view requests
    Then I should see the knock request from fan "barcelonaFan_002"
    And I accept the knock request from fan "barcelonaFan_002"
    Then I should see the knock request from fan "barcelonaFan_006"
    And I reject the knock request from fan "barcelonaFan_006"
    # Verify approved knock allows entry
    When I login with storage state as fan "barcelonaFan_002"
    And I go to "Backchat"
    And I click the room topic "Auto Locked Room" in the Live section
    Then I should see exactly 1 audience in the room
    # Verify denied knock prevents entry
    When I login with storage state as fan "barcelonaFan_006"
    And I go to "Backchat"
    And I click the room topic "Auto Locked Room" in the Live section
    Then I should see button "Knock"
    # Teardown: Host deletes the room
    When I login with storage state as fan "barcelonaFan_001"
    And I go to "Backchat"
    And I click the room topic "Auto Locked Room" in the Live section
    And I click "✌🏽 Leave quietly"
    And I wait for "Leaving without a replacement host closes the room."
    And I click button "Leave & close"

  @J18-TC04 @regression
  Scenario: Knock Room — host accepts one knock and declines another
    Given I login with storage state as fan "barcelonaFan_001"
    And I close all active rooms hosted by "barcelonaFan_001" via API
    When I go to "Backchat"
    And I click button "NEW LOCKER ROOM"
    And I fill in the following Locker Room details:
      | topic    | Auto Knock Room |
      | roomType | locked          |
    And I click button "CREATE ROOM & SEND INVITES"
    Then I should see the "Room created!" modal in Backchat
    And I should see the newly created room topic in the success modal
    And I click button "Okay"
    # Fan 002 sends a knock request
    When I login with storage state as fan "barcelonaFan_002"
    And I go to "Backchat"
    And I click the room topic "Auto Knock Room" in the Live section
    And I click button "Knock"
    # Fan 006 sends a knock request
    When I login with storage state as fan "barcelonaFan_006"
    And I go to "Backchat"
    And I click the room topic "Auto Knock Room" in the Live section
    And I click button "Knock"
    # Host reviews knock requests — accepts fan 002, rejects fan 006
    When I login with storage state as fan "barcelonaFan_001"
    And I go to "Backchat"
    And I click the room topic "Auto Knock Room" in the Live section
    And I click the audience icon to view requests
    Then I should see the knock request from fan "barcelonaFan_002"
    And I accept the knock request from fan "barcelonaFan_002"
    Then I should see the knock request from fan "barcelonaFan_006"
    And I reject the knock request from fan "barcelonaFan_006"
    # Accepted fan joins as audience
    When I login with storage state as fan "barcelonaFan_002"
    And I go to "Backchat"
    And I click the room topic "Auto Knock Room" in the Live section
    Then I should see exactly 1 audience in the room
    # Declined fan still sees Knock button and cannot enter
    When I login with storage state as fan "barcelonaFan_006"
    And I go to "Backchat"
    And I click the room topic "Auto Knock Room" in the Live section
    Then I should see button "Knock"
    # Teardown: Host closes the room
    When I login with storage state as fan "barcelonaFan_001"
    And I go to "Backchat"
    And I click the room topic "Auto Knock Room" in the Live section
    And I click "✌🏽 Leave quietly"
    And I wait for "Leaving without a replacement host closes the room."
    And I click button "Leave & close"

  @J08-TC01 @J09-TC06 @regression
  Scenario: Verify scheduled room appears as Upcoming
    Given I login with storage state as fan "barcelonaFan_001"
    And I close all active rooms hosted by "barcelonaFan_001" via API
    When I go to "Backchat"
    And I click button "NEW LOCKER ROOM"
    And I schedule a new Locker Room for 2 minutes from now:
      | topic    | Auto Upcoming Room |
      | roomType | open               |
    And I click button "CREATE ROOM & SEND INVITES"
    Then I should see the "Room created!" modal in Backchat
    And I click button "Okay"
    And I should see the room topic "Auto Upcoming Room" in the Upcoming section
    And I wait 2 minutes
    And I refresh the page
    Then I should see the room topic "Auto Upcoming Room" in the Live section
    # Teardown: Host deletes the room
    When I click the room topic "Auto Upcoming Room" in the Live section
    And I click "✌🏽 Leave quietly"
    And I wait for "Leaving without a replacement host closes the room."
    And I click button "Leave & close"
