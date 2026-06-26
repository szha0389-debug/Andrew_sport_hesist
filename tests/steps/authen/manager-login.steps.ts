import { Given, When, Then } from '../../fixtures';
import { testAccounts, TestAccount } from '../../test-accounts';
import { createApiContext, apiPost, apiGet } from '../../helpers/api-helper';
import { expect } from '@playwright/test';

type LoginResponseBody = {
  token?: string;
  data?: {
    access?: string;
    [key: string]: unknown;
  };
  [key: string]: unknown;
};

/**
 * Masks an email address for safe logging by showing only the first two
 * characters of the local part, e.g. `ab***@example.com`.
 *
 * @param email - The full email address to mask.
 * @returns The masked email string, or `'masked-email'` if the input is malformed.
 */
function maskEmail(email: string): string {
  const [localPart, domainPart] = email.split('@');
  if (!localPart || !domainPart) {
    return 'masked-email';
  }

  const visible = localPart.slice(0, 2);
  return `${visible}***@${domainPart}`;
}

/**
 * Returns the top-level keys of a plain object.
 * Returns an empty array for non-objects, arrays, or falsy values.
 *
 * @param value - Any value to inspect.
 * @returns An array of top-level key names, or `[]` if not a plain object.
 */
function getTopLevelKeys(value: unknown): string[] {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return [];
  }
  return Object.keys(value as Record<string, unknown>);
}

/**
 * Decodes a base64url-encoded JWT segment and parses it as JSON.
 * Throws a descriptive error if decoding or parsing fails, or if the result
 * is not a plain object.
 *
 * @param part  - A single base64url-encoded JWT segment (header or payload).
 * @param label - Human-readable label used in error messages (`'header'` or `'payload'`).
 * @returns The decoded JSON object.
 * @throws {Error} If base64url decoding fails, JSON parsing fails, or the
 *                 result is not a plain object.
 */
function decodeJwtPartJson(part: string, label: 'header' | 'payload'): Record<string, unknown> {
  const normalized = part.replace(/-/g, '+').replace(/_/g, '/');
  const padding = '='.repeat((4 - (normalized.length % 4)) % 4);
  const base64 = normalized + padding;

  let decoded = '';
  try {
    decoded = atob(base64);
  } catch {
    throw new Error(`Invalid JWT ${label}: base64url decode failed`);
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(decoded);
  } catch {
    throw new Error(`Invalid JWT ${label}: JSON parse failed`);
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error(`Invalid JWT ${label}: expected JSON object`);
  }

  return parsed as Record<string, unknown>;
}

/**
 * Resolves a management `TestAccount` from the shared `testAccounts` map
 * using one of three lookup strategies (tried in order):
 *  1. Exact map key match  (e.g. `'barcelonaMgmt_001'`)
 *  2. Account `id` field match  (e.g. `'mgmt002'`)
 *  3. Account `displayName` match  (e.g. `'Test Management 002'`)
 *
 * All comparisons are case-insensitive. Only accounts with `role === 'management'`
 * are considered valid matches.
 *
 * @param selector - A string identifying the desired management account.
 * @returns The matched `TestAccount`.
 * @throws {Error} If no matching management account is found, with a list of
 *                 all available management account keys, ids, and display names.
 */
function resolveManagementAccount(selector: string): TestAccount {
  const normalized = selector.trim().toLowerCase();
  const entries = Object.entries(testAccounts);

  // 1) exact map key (e.g. barcelonaMgmt_001)
  const byKey = entries.find(([key]) => key.toLowerCase() === normalized)?.[1];
  if (byKey?.role === 'management') {
    return byKey;
  }

  // 2) account id field (e.g. mgmt002)
  const byId = entries.find(([, account]) => account.id.toLowerCase() === normalized)?.[1];
  if (byId?.role === 'management') {
    return byId;
  }

  // 3) display name (e.g. Test Management 002)
  const byDisplayName = entries.find(([, account]) => account.displayName.toLowerCase() === normalized)?.[1];
  if (byDisplayName?.role === 'management') {
    return byDisplayName;
  }

  const available = entries
    .filter(([, account]) => account.role === 'management')
    .map(([key, account]) => `${key} (id: ${account.id}, name: ${account.displayName})`)
    .join(', ');

  throw new Error(
    `Management account \"${selector}\" was not found. Use account key, id, or display name. Available management accounts: ${available}`
  );
}

/**
 * Step: `Given a valid management user exists`
 * Sets the default management account (`barcelonaMgmt_001`) in scenario context.
 */
Given('a valid management user exists', async ({ shContext }) => {
  // Set up the test account in scenario context
  shContext.currentAccount = testAccounts.barcelonaMgmt_001;
});

/**
 * Step: `Given a valid management user {string} exists`
 * Resolves the named management account (by key, id, or display name) and
 * stores it in scenario context for use by subsequent steps.
 *
 * @param accountSelector - Key, id, or display name of the management account.
 */
Given('a valid management user {string} exists', async ({ shContext }, accountSelector: string) => {
  shContext.currentAccount = resolveManagementAccount(accountSelector);
});

/**
 * Step: `When I login as a valid management user`
 * Performs a full manager authentication flow against the backend API:
 *  1. Resolves the management account from scenario context.
 *  2. Creates a Playwright `APIRequestContext` scoped to the staging admin URL.
 *  3. POSTs credentials to `/api/auth/auth0/manager/login/`.
 *  4. Asserts HTTP 200 and extracts the JWT from `data.access` or `token`.
 *  5. Validates the JWT structure: 3-part base64url format, valid header
 *     (`alg`, optional `typ`), valid payload (`sub` or `exp`), non-empty signature.
 *
 * Stores the JWT token and raw login response in `shContext.apiAuth`.
 *
 * @throws {Error} If no account is pre-selected, the API base URL is missing,
 *                 the login request fails, or the JWT format is invalid.
 */
When('I login as a valid management user', async ({ shContext }) => {
  // Step 1: Resolve management account (key/id/name)
  const acct = shContext.currentAccount;
  if (!acct) {
    throw new Error('Manager account must be selected in a Given step before login');
  }
  const accountAlias = `mgmt:${acct.id}`;
  console.log('🔐 Manager account resolved:', {
    alias: accountAlias,
    accountId: acct.id,
    emailMasked: maskEmail(acct.email),
  });

  // Prepare API context
  const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env || {};
  const apiBaseUrl = env.BASE_URL_STAGING_ADMIN || env.BASE_URL_STAGING;
  if (!apiBaseUrl) {
    throw new Error('Manager API base URL must be configured for this scenario');
  }
  shContext.apiAuth.apiContext = await createApiContext(apiBaseUrl);

  // Step 2: POST /manager/login with credentials
  console.log('🔐 Attempting manager login:', {
    alias: accountAlias,
    accountId: acct.id,
  });
  const loginStartedAt = Date.now();
  shContext.apiAuth.loginResponse = await apiPost(shContext.apiAuth.apiContext, '/api/auth/auth0/manager/login/', {
    username: acct.email,  // API expects 'username' field
    password: acct.password,
  });
  const loginDurationMs = Date.now() - loginStartedAt;
  const loginResponse = shContext.apiAuth.loginResponse;

  // Validate login response
  expect(loginResponse).toBeDefined();

  const responseBody = loginResponse.body as LoginResponseBody;
  const responseKeys = getTopLevelKeys(responseBody);

  if (!loginResponse.ok || loginResponse.status !== 200) {
    const errorMessage = `Manager login failed. status=${loginResponse.status}, responseKeys=[${responseKeys.join(', ')}]`;
    console.error('✗ Manager login failed', {
      status: loginResponse.status,
      responseKeys,
    });
    throw new Error(errorMessage);
  }

  expect(loginResponse.ok).toBe(true);
  expect(loginResponse.status).toBe(200);
  expect(loginResponse.body).toBeTruthy();

  console.log('✓ Login API returned 200 OK', {
    status: loginResponse.status,
    durationMs: loginDurationMs,
    responseKeys,
  });

  // Step 3: Extract JWT from response (data.access or token)
  if (responseBody?.data?.access) {
    shContext.apiAuth.jwtToken = responseBody.data.access;
    console.log('✓ JWT extracted from body.data.access');
  } else if (responseBody?.token) {
    shContext.apiAuth.jwtToken = responseBody.token;
    console.log('✓ JWT extracted from body.token');
  } else {
    throw new Error(
      `No JWT found in login response. Expected data.access or token. status=${loginResponse.status}, responseKeys=[${responseKeys.join(', ')}]`
    );
  }

  // Step 4: Validate JWT format (must be three base64 parts separated by dots)
  expect(shContext.apiAuth.jwtToken).toBeTruthy();
  const jwtParts = shContext.apiAuth.jwtToken.split('.');
  expect(jwtParts.length).toBe(3);

  const [headerPart, payloadPart, signaturePart] = jwtParts;
  const header = decodeJwtPartJson(headerPart, 'header');
  const payload = decodeJwtPartJson(payloadPart, 'payload');

  expect(typeof header.alg).toBe('string');
  if (header.typ !== undefined) {
    expect(typeof header.typ).toBe('string');
  }

  const hasSubOrExp = typeof payload.sub === 'string' || typeof payload.exp === 'number';
  expect(hasSubOrExp).toBe(true);

  // Signature should still be present even when not verified cryptographically here.
  expect(signaturePart).toBeTruthy();
  expect(signaturePart.length).toBeGreaterThan(0);
  
  console.log('✓ JWT format validated: 3 base64 parts separated by dots');
});

/**
 * Step: `Then login API should return a token`
 * Asserts that the login response stored in scenario context is defined,
 * succeeded (`ok === true`), and that a non-empty JWT token was extracted.
 */
Then('login API should return a token', ({ shContext }) => {
  expect(shContext.apiAuth.loginResponse).toBeDefined();
  expect(shContext.apiAuth.loginResponse!.ok).toBe(true);
  expect(shContext.apiAuth.jwtToken).toBeTruthy();
});

/**
 * Step: `Then I can access management endpoints using the JWT token`
 * Verifies end-to-end authorization for the `/api/seasons/` endpoint:
 *  - Step 5a: Sends an unauthenticated GET and asserts a `401` or `403` response
 *    to confirm the endpoint is protected.
 *  - Step 5b: Sends an authenticated GET with `Authorization: Bearer <JWT>` and
 *    asserts a `200 OK` response to confirm the token grants access.
 *
 * The anonymous `APIRequestContext` is always disposed in a `finally` block
 * to prevent resource leaks.
 *
 * @throws {Error} If either the unauthenticated or authenticated assertion fails.
 */
Then('I can access management endpoints using the JWT token', async ({ shContext }) => {
  // Step 5a: Attempt access without token (should fail)
  expect(shContext.apiAuth.apiContext).toBeDefined();
  console.log('🔐 Testing: GET /api/seasons/ without Authorization header');
  const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env || {};
  const apiBaseUrl = env.BASE_URL_STAGING_ADMIN || env.BASE_URL_STAGING;
  expect(apiBaseUrl).toBeTruthy();

  const anonymousContext = await createApiContext(apiBaseUrl!);
  let anonymousResponse;
  try {
    anonymousResponse = await apiGet(anonymousContext, '/api/seasons/');
  } finally {
    await anonymousContext.dispose();
  }

  expect([401, 403]).toContain(anonymousResponse.status);
  console.log('✓ Anonymous request rejected with status', anonymousResponse.status);

  // Step 5b: Access with JWT token (should succeed)
  console.log('🔐 Testing: GET /api/seasons/ with Bearer JWT');
  const seasonsResponse = await apiGet(shContext.apiAuth.apiContext!, '/api/seasons/', {
    headers: {
      'Authorization': `Bearer ${shContext.apiAuth.jwtToken}`
    }
  });

  // Assert authentication and endpoint access
  expect(seasonsResponse.status).toBe(200);
  expect(seasonsResponse.ok).toBe(true);
  expect(seasonsResponse.body).toBeDefined();
  
  console.log('✓ Authenticated request returned 200 OK');
  console.log('✓ Manager authentication and endpoint access verified');
});
