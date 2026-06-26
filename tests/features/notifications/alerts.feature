Feature: Alerts

  As a fan of the club
  I want to receive and manage alerts for system events
  So that I am informed about important updates affecting my ideas and proposals

  Rule: System events generate alerts visible to fans

    @J13-TC03 @regression
    Scenario: Mark All as Read clears the notification badge
      Given create 5 proposals with notifications for user "barcelonaFan_001" liked by "barcelonaFan_002"
      And I login with storage state as fan "barcelonaFan_001"
      When I go to "War Room"
      And I refresh the page
      Then the notification bell should show an unread notification count
      When I click the notification bell
      Then the notification badge should show an unread count
      When I click "See all notifications"
      Then the notification unread badge should not be visible

    @J13-TC01 @regression
    Scenario: In-app notification received and viewed after idea becomes a proposal
      Given I login with storage state as fan "barcelonaFan_001"
      And create single position proposals by user "barcelonaFan_001"
      When like created proposals by user "barcelonaFan_002"
      And I go to "War Room"
      And I refresh the page
      Then the notification bell should show an unread notification count
      When I click the notification bell
      Then I should see the idea promoted notification in the notification panel
      When I click on the idea promoted notification
      Then the notification unread count should have decreased

    @J24-TC04 @J24-TC01 @J24-TC02 @J24-TC03 @regression
    Scenario: System event triggers alert; fan dismisses it, then views list and detail
      # RBS-627 [24-TC04]: Trigger alert — veto, fan rejects veto, then management cancels idea
      Given create single position proposals by user "barcelonaFan_001"
      When I login with storage state as management "barcelonaMgmt_001"
      And I go to "Ideas"
      And I "Veto" this created idea in Management Portal
      And I input reason "Automation veto reason" in the veto reason field
      Then I should see the veto success message

      When I login with storage state as fan "barcelonaFan_001"
      And I go to "War Room"
      And I open the details of the created idea
      And I click "Idea To Reject Veto"
      And I click "Post Idea"
      Then I should see the message "YOUR IDEA TO REJECT THE VETO IS POSTED"

      When I login with storage state as management "barcelonaMgmt_001"
      And I go to "Ideas"
      And I cancel the created idea in Management Portal

      # RBS-626 [24-TC03]: Fan logs in — system alert popup appears immediately, then dismiss it
      When I login with storage state as fan "barcelonaFan_001"
      Then the system alert popup should be visible
      When I dismiss the system alert popup
      And I refresh the page

      # RBS-624 [24-TC01]: View Alerts List via notification bell
      When I go to "War Room"
      And I click the notification bell
      And I click "See all notifications"
      Then the alerts list should contain an alert for the cancelled idea

      # RBS-625 [24-TC02]: View Alert Detail — click View, drawer opens, close with arrow
      When I click "View"
      Then the alert detail should be visible
      When I close the alert detail drawer
