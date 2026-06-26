Feature: Forgot Password Authentication

  Rule: Forgot Password Functionality

    Background:
      Given I am on the Forgot Password page

    @regression
    Scenario: Verify Forgot Password page default state
      Then I should be navigated to the Forgot Password page
      And The default reset method should be Email
      When I click button "Proceed"
      Then I should remain on the correct reset page

    @regression
    Scenario Outline: Verify forgot password validation errors with email "<email>"
      When I click button "Proceed"
      And I enter email "<email>" and password "N/A"
      And I click button "Email Me"
      Then I should see an error message "<error>"

      Examples:
        | email           | error                                                                                  |
        |                 | Please enter email                                                                     |
        | invalid         | Please enter a valid email address!                                                    |
        | abc@example.com | The email address you provided is not associated to any account. Please try a new one. |

  Rule: Create New Password

    @J13-TC04 @regression
    Scenario: Verify forgot password email notification is received with correct content
      Given I am on the Forgot Password page
      Then The default reset method should be Email
      When I click button "Proceed"
      And I enter a registered email
      And I click button "Email Me"
      Then I should see the Email Sent success message
      And I check the reset password email content
      And the email should contain a password reset link
      When I click the reset password link
      Then I should be navigated to the Create New Password page
      And I should see the create new password form

    @J05-TC04 @regression @critical
    Scenario: Verify success message when reset email is sent successfully
      Given I am on the Forgot Password page
      When I enter a registered email
      And I click button "Email Me"
      Then I should see the Email Sent success message
      And I check the reset password email content
      When I click the reset password link
      Then I should be navigated to the Create New Password page
      When I enter a valid new password "NewValidPass1!"
      And I enter the same confirm password
      And I click button "Change Password"
      Then I should see a password update success message
      When I am on the Sign In page
      And I enter the email and new password
      And I click button "Sign In"
      Then I should be logged in successfully

  Rule: Reset password link behavior (expired/reused)

    @regression
    Scenario Outline: Verify reset password link behavior "<status>"
      Given I am on the Forgot Password page
      And <link_state>
      When I click the reset password link
      Then I should see an expired link behavior

      Examples:
        | link_state                          | status  |
        | I have used the reset password link | reused  |
        | The reset password link is expired  | expired |