Feature: Fan API Security

  @J19-TC04 @regression
  Scenario: Unauthenticated and authenticated access to proposals API
    # ── Without token: should be rejected ─────────────────────────────────────
    Given I have an API client
    When I send a GET request to "/api/proposals/"
    Then the response status should be unauthorized

    # ── With fan token: should succeed ────────────────────────────────────────
    Given I have an API client authenticated as fan "barcelonaFan_001"
    When I send a GET request to "/api/proposals/"
    Then the response should be successful

  @J19-TC06 @regression
  Scenario: Unauthenticated payment charge request is rejected
    Given I have an API client
    When I send a POST request to "/api/payment/charge" with JSON:
      """
      {"type":"deposit","credit_amount":1}
      """
    Then the response status should be unauthorized

  @J19-TC07 @regression
  Scenario: Authenticated fan can fetch joined clubs via API
    Given I have an API client authenticated as fan "barcelonaFan_001"
    When I send a GET request to "/api/user-clubs/"
    Then the response should be successful
    And the response body should be a non-empty list
