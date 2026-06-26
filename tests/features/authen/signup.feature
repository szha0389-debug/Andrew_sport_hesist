Feature: Sign Up Authentication

  Rule: ADULT REGISTRATION TO WAR ROOM (GUEST)

    @J01-TC01 @critical @regression
    Scenario: New adult user registers as a Guest via email and reaches the War Room
      Given I am on the Sign Up page
      When I enter a valid email for signup
      And I enter a valid password for signup
      And I click button "Continue"
      Then I should see the Verify Your Account screen
      And I verify the signup email
      And I select to become a guest user
      And I provide my name and username
      And I provide my additional details
      And I select my favorite club
      Then I should reach the War Room

    @J01-TC04 @regression
    Scenario Outline: Verify sign up validation errors with email "<email>" and password "<password>"
      Given I am on the Sign Up page
      When I enter email "<email>" and password "<password>"
      And I click button "Continue"
      Then I should see an error message "<error>"

      Examples:
        | email              | password       | error                                                           |
        | invalid-email      | StrongPass1!   | Please enter a valid email address.                             |
        | valid@mail.com     | short          | Password must be at least 8 characters.                         |
        | valid@mail.com     | nouppercase1!  | Password must contain at least one upper case letter.           |
        | valid@mail.com     | NoSpecialChar1 | Password must contain at least one symbol or special character. |
        | uyen@praxis-au.com | StrongPass1!   | Email already exist.                                            |

  Rule: PROVINCE/STATE AND RESIDENTIAL ADDRESS VALIDATION DURING SIGNUP

    @J01-TC07 @J01-TC06 @regression
    Scenario: Verify province/state and address field behaviour on additional details step
      Given I am on the Sign Up page
      When I enter a valid email for signup
      And I enter a valid password for signup
      And I click button "Continue"
      Then I should see the Verify Your Account screen
      And I verify the signup email
      And I select to become a guest user
      And I provide my name and username
      Then the province dropdown should show no options when no country is selected
      When I verify province dropdown updates for available countries in the list
      When I search the address field with "Surry Hills"
      Then the address suggestions should show suburb-level results
      When I search the address field with "123 Улица Тест"
      Then the address field should handle the input or show an error
      When I type an unrecognized address "ZZZZZ Invalid Place 99999 XYZ"
      Then I should be able to enter the address manually in the field
      When I search the address field with "PO Box 1234"
      Then the address should be accepted or rejected based on the platform policy

  Rule: ADULT REGISTRATION TO WAR ROOM (MEMBER)

