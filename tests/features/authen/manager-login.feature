Feature: Manager Login API

  # this feature exercises the backend directly rather than the UI
  # it uses the steps defined in manager-login.steps.ts

  @J05-TC07 @regression
  Scenario: Manager can sign in via API and receive a JWT
  Given a valid management user "barcelonaMgmt_001" exists
  When I login as a valid management user
  Then login API should return a token
  And I can access management endpoints using the JWT token


