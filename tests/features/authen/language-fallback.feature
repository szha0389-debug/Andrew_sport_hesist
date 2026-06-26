Feature: Language Fallback

  Rule: Unsupported language codes in the URL redirect to English

    @J20-TC09 @regression
    Scenario: Navigating with unsupported language code falls back to English
      Given I login with storage state as fan "barcelonaFan_007"
      When I navigate directly to path "/xx/war-room"
      Then I should not see raw translation keys on the page
      When I go to "War Room"
      Then the URL should be corrected to use "/en/"
