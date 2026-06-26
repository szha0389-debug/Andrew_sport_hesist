@backchat
Feature: Backchat

  Rule: Access Control & Role Enforcement

    @J06-TC05 @J09-TC01 @smoke
    Scenario: Non-member encounters restrictions in Fan Stadium and Locker Rooms
      Given I login with storage state as fan "barcelonaFan_004"
      When I go to "Backchat"
      And I attempt to join the Fan Stadium discussion
      Then I should see the message "You do not have permission to access this resource."
      
      When I refresh the page
      And I click button "NEW LOCKER ROOM"
      Then I should see the become a member modal
      
      When I refresh the page
      And I click on the first Live Locker Room
      Then I should see the message "You do not have permission to access this resource."

    @J09-TC01 @regression
    Scenario: Standard member interacts with Stadium and Locker Rooms
      Given I login with storage state as fan "barcelonaFan_001"
      And I close all active rooms hosted by "barcelonaFan_001" via API
      When I go to "Backchat"
      And I attempt to join the Fan Stadium discussion
      Then I should see the chat input field
      
      When I send a random message with an emoji
      Then I should see the sent random message in the chat
      
      When I go to "Backchat"
      And I click button "NEW LOCKER ROOM"
      And I fill in the following Locker Room details:
        | topic    | Auto Open Room |
        | roomType | open           |
      And I click button "CREATE ROOM & SEND INVITES"
      Then I should see the "Room created!" modal in Backchat
      And I should see the newly created room topic in the success modal
      And I click button "Okay"

      When I refresh the page
      And I click button "NEW LOCKER ROOM"
      And I fill in the following Locker Room details:
        | topic    | Auto Locked Room |
        | roomType | locked           |
      And I click button "CREATE ROOM & SEND INVITES"
      Then I should see the "Room created!" modal in Backchat
      And I should see the newly created room topic in the success modal
      And I click button "Okay"

      When I login with storage state as fan "barcelonaFan_002"
      And I go to "Backchat"
      And I click on the first "open" Room
      Then I should successfully join the room
      
      When I go to "Backchat"
      And I click on the first "locked" Room
      Then I should see the "LOCKED ROOM" knock drawer
      And I click button "KNOCK"

    @J09-TC08 @regression
    Scenario: Member voluntarily leaves an open locker room
      Given I login with storage state as fan "barcelonaFan_001"
      And I close all active rooms hosted by "barcelonaFan_001" via API
      When I go to "Backchat"
      And I click button "NEW LOCKER ROOM"
      And I fill in the following Locker Room details:
        | topic    | Auto Open Room |
        | roomType | open           |
      And I click button "CREATE ROOM & SEND INVITES"
      Then I should see the "Room created!" modal in Backchat
      And I should see the newly created room topic in the success modal
      And I click button "Okay"

      When I login with storage state as fan "barcelonaFan_002"
      And I go to "Backchat"
      And I join and leave an active locker room
      Then I should be removed from the locker room

  Rule: Co-Host Takeover

    @RBS-536 @J09-TC10 @regression
    Scenario: Promoted audience member takes over when the original host leaves
      Given I login with storage state as fan "barcelonaFan_002"
      And I close all active rooms hosted by "barcelonaFan_002" via API
      And I go to "Backchat"
      When I create a new takeover room inviting fan "barcelonaFan_007"

      When I switch to account "barcelonaFan_007"
      And I go to "Backchat"
      And I accept the live room invitation for the created room
      Then I should join the created room as audience

      When I switch to account "barcelonaFan_002"
      And I go to "Backchat"
      And I open the created live room
      And I promote fan "barcelonaFan_007" from the audience

      When I switch to account "barcelonaFan_007"
      Then I should receive and accept the co-host invitation
      And I should be listed as a host in the created room as fan "barcelonaFan_007"

      When I switch to account "barcelonaFan_002"
      And I leave the created room as the original host

      When I switch to account "barcelonaFan_007"
      Then fan "barcelonaFan_007" should remain in the created room as the only host
      And I close all active rooms hosted by "barcelonaFan_007" via API

    @RBS-536 @J09-TC11 @regression
    Scenario: Room closes when the original host leaves with no co-host
      Given I login with storage state as fan "barcelonaFan_002"
      And I close all active rooms hosted by "barcelonaFan_002" via API
      And I go to "Backchat"
      When I create a new open room for the takeover test
      And I open the created live room
      And I leave the created room as the sole host
      Then I should not see the room topic "RBS-536 Sole Host" in the Live section
