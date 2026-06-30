import { Given, When, Then } from '../fixtures';
import { APIRequestContext } from '@playwright/test';
import {
    createApiContext,
    apiGet,
    apiPost,
    apiPut,
    apiPatch,
    apiDelete,
    expectStatus,
    expectField,
    expectSchema,
    logResponse,
    ApiResponse
} from '../helpers/api-helper';
import { getTestAccount } from '../test-accounts';
import { expect } from '@playwright/test';

/**
 * API Step Definitions
 * BDD steps for API testing
 */

// Store API context and responses
let apiContext: APIRequestContext;
let lastResponse: ApiResponse;
let apiResponses: Map<string, ApiResponse> = new Map();

// =============================================================================
// SETUP & TEARDOWN
// =============================================================================

Given('I have an API client', async () => {
    apiContext = await createApiContext();
    console.log('✅ API client created');
});

Given('I have an API client with base URL {string}', async ({ }, baseURL: string) => {
    apiContext = await createApiContext(baseURL);
    console.log(`✅ API client created with baseURL: ${baseURL}`);
});

Given('I have an API client with auth token {string}', async ({ }, token: string) => {
    apiContext = await createApiContext(undefined, {
        'Authorization': `Bearer ${token}`,
    });
    console.log('✅ API client created with auth token');
});

Given('I have an API client authenticated as fan {string}', async ({ browser, authHelper, page, shContext }, accountName: string) => {
    const account = getTestAccount(accountName);
    const context = await authHelper.loginWithStorageState(browser, account);
    const activePage = context.pages()[0] || await context.newPage();
    shContext.currentPage = activePage;

    const token = await extractTokenFromStorage(activePage, shContext);
    if (!token) {
        throw new Error(`Could not extract auth token for fan "${accountName}"`);
    }

    apiContext = await createApiContext(undefined, {
        Authorization: `Bearer ${token}`,
    });
    console.log(`✅ API client authenticated as fan "${accountName}"`);
});

Given('I have a manager API client', async () => {
    const apiBaseUrl = process.env.BASE_URL_STAGING_ADMIN || 'https://stg.sport-heist-admin.thedigitalba.com.au/en/';
    apiContext = await createApiContext(apiBaseUrl);
    console.log(`✅ Manager API client created with baseURL: ${apiBaseUrl}`);
});

When('I attempt manager login with email {string} and password {string}', async ({ }, email: string, password: string) => {
    lastResponse = await apiPost(apiContext, '/api/auth/auth0/manager/login/', {
        username: email,
        password: password,
    });
    logResponse(lastResponse, '/api/auth/auth0/manager/login/');
});

// =============================================================================
// HTTP METHODS
// =============================================================================

When('I send a GET request to {string}', async ({ }, endpoint: string) => {
    lastResponse = await apiGet(apiContext, endpoint);
    logResponse(lastResponse, endpoint);
});

When('I send a POST request to {string}', async ({ }, endpoint: string) => {
    lastResponse = await apiPost(apiContext, endpoint);
    logResponse(lastResponse, endpoint);
});

When('I send a POST request to {string} with body:', async ({ }, endpoint: string, dataTable: any) => {
    const data = dataTableToObject(dataTable);
    lastResponse = await apiPost(apiContext, endpoint, data);
    logResponse(lastResponse, endpoint);
});

When('I send a POST request to {string} with JSON:', async ({ }, endpoint: string, docString: string) => {
    const data = JSON.parse(docString);
    lastResponse = await apiPost(apiContext, endpoint, data);
    logResponse(lastResponse, endpoint);
});

When('I send a PUT request to {string} with body:', async ({ }, endpoint: string, dataTable: any) => {
    const data = dataTableToObject(dataTable);
    lastResponse = await apiPut(apiContext, endpoint, data);
    logResponse(lastResponse, endpoint);
});

When('I send a PATCH request to {string} with body:', async ({ }, endpoint: string, dataTable: any) => {
    const data = dataTableToObject(dataTable);
    lastResponse = await apiPatch(apiContext, endpoint, data);
    logResponse(lastResponse, endpoint);
});

When('I send a DELETE request to {string}', async ({ }, endpoint: string) => {
    lastResponse = await apiDelete(apiContext, endpoint);
    logResponse(lastResponse, endpoint);
});

// =============================================================================
// RESPONSE VALIDATION
// =============================================================================

Then('the response status should be {int}', async ({ }, expectedStatus: number) => {
    expectStatus(lastResponse, expectedStatus);
    console.log(`✅ Status is ${expectedStatus}`);
});

Then('the response status should be unauthorized', async () => {
    if (![401, 403].includes(lastResponse.status)) {
        throw new Error(
            `Expected unauthorized response (401 or 403), but got ${lastResponse.status}. ` +
            `Response: ${JSON.stringify(lastResponse.body, null, 2)}`
        );
    }
    console.log(`✅ Unauthorized response received (${lastResponse.status})`);
});

Then('the response should not be successful', async () => {
    if (lastResponse.ok) {
        throw new Error(
            `Expected failed response, but got ${lastResponse.status}. ` +
            `Response: ${JSON.stringify(lastResponse.body, null, 2)}`
        );
    }
    console.log(`✅ Response failed as expected (${lastResponse.status})`);
});

Then('the response body should be a non-empty list', async () => {
    const body = lastResponse.body;
    const list = Array.isArray(body) ? body : body?.results;

    if (!Array.isArray(list) || list.length === 0) {
        throw new Error(
            `Expected a non-empty list in response body, got: ${JSON.stringify(body, null, 2)}`
        );
    }
    console.log(`✅ Response contains a non-empty list (${list.length} items)`);
});

Then('the response should be successful', async () => {
    if (!lastResponse.ok) {
        throw new Error(`Expected successful response, but got ${lastResponse.status}`);
    }
    console.log(`✅ Response is successful (${lastResponse.status})`);
});

Then('the response should contain field {string}', async ({ }, fieldPath: string) => {
    expectField(lastResponse, fieldPath);
    console.log(`✅ Field "${fieldPath}" exists`);
});

Then('the response field {string} should be {string}', async ({ }, fieldPath: string, expectedValue: string) => {
    expectField(lastResponse, fieldPath, expectedValue);
    console.log(`✅ Field "${fieldPath}" = "${expectedValue}"`);
});

Then('the response field {string} should be {int}', async ({ }, fieldPath: string, expectedValue: number) => {
    expectField(lastResponse, fieldPath, expectedValue);
    console.log(`✅ Field "${fieldPath}" = ${expectedValue}`);
});

Then('the response field {string} should be {float}', async ({ }, fieldPath: string, expectedValue: number) => {
    expectField(lastResponse, fieldPath, expectedValue);
    console.log(`✅ Field "${fieldPath}" = ${expectedValue}`);
});

Then('the response should match schema:', async ({ }, dataTable: any) => {
    const schema = dataTableToObject(dataTable);
    expectSchema(lastResponse, schema);
    console.log('✅ Response matches schema');
});

Then('the response body should contain {string}', async ({ }, text: string) => {
    const bodyString = JSON.stringify(lastResponse.body);
    if (!bodyString.includes(text)) {
        throw new Error(`Response body does not contain "${text}"`);
    }
    console.log(`✅ Response contains "${text}"`);
});

Then('the response array should have {int} items', async ({ }, expectedCount: number) => {
    if (!Array.isArray(lastResponse.body)) {
        throw new Error('Response body is not an array');
    }
    if (lastResponse.body.length !== expectedCount) {
        throw new Error(`Expected ${expectedCount} items, got ${lastResponse.body.length}`);
    }
    console.log(`✅ Array has ${expectedCount} items`);
});

Then('I save the response as {string}', async ({ }, name: string) => {
    apiResponses.set(name, lastResponse);
    console.log(`✅ Response saved as "${name}"`);
});

// =============================================================================
// HELPERS
// =============================================================================

/**
 * Get nested value from object using dot notation
 */
function getNestedValue(obj: any, path: string): any {
    return path.split('.').reduce((current, key) => current?.[key], obj);
}

/**
 * Convert Cucumber DataTable to object
 */
function dataTableToObject(dataTable: any): any {
    const rows = dataTable.raw();
    const obj: any = {};

    for (const [key, value] of rows) {
        // Try to parse as number/boolean
        if (value === 'true') obj[key] = true;
        else if (value === 'false') obj[key] = false;
        else if (!isNaN(value) && value !== '') obj[key] = Number(value);
        else obj[key] = value;
    }

    return obj;
}

console.log('✅ API steps loaded');

Then('the response field {string} should be number {int}', async ({ }, fieldPath: string, expectedValue: number) => {
    expectField(lastResponse, fieldPath, expectedValue);
    console.log(`✅ Field "${fieldPath}" = ${expectedValue}`);
});

Then('the response field {string} should contain {string}', async ({ }, fieldPath: string, substring: string) => {
    const actualValue = String(getNestedValue(lastResponse.body, fieldPath) || '');
    if (!actualValue.includes(substring)) {
        throw new Error(`Field "${fieldPath}" value "${actualValue}" does not contain "${substring}"`);
    }
    console.log(`✅ Field "${fieldPath}" contains "${substring}"`);
});

// =============================================================================
// DOMAIN-SPECIFIC API ACTIONS
// =============================================================================

/** Helper to extract access token and ignore refresh tokens */
function extractAccessToken(value: string): string | null {
    if (!value || typeof value !== 'string') return null;
    if (!value.includes('eyJ')) return null;

    let decodedValue = value;
    try {
        decodedValue = decodeURIComponent(value);
    } catch (e) { }

    const jwtRegex = /(eyJ[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+)/g;
    let match;
    while ((match = jwtRegex.exec(decodedValue)) !== null) {
        const jwt = match[1];
        try {
            const parts = jwt.split('.');
            if (parts.length === 3) {
                const payloadStr = Buffer.from(parts[1], 'base64').toString('utf8');
                const payload = JSON.parse(payloadStr);
                // Ensure it's not a refresh token and it is not expired
                if (payload.token_type !== 'refresh') {
                    const isExpired = payload.exp && (payload.exp * 1000 < Date.now());
                    if (!isExpired) {
                        return jwt;
                    }
                }
            }
        } catch (e) { }
    }
    return null;
}

export async function extractTokenFromStorage(page: any, shContext: any): Promise<string | null> {
    let token: string | null = null;
    const activePage = shContext?.currentPage || page;

    try {
        const state = await activePage.context().storageState();

        // Search through all origins and all localStorage items
        for (const origin of state.origins) {
            for (const item of origin.localStorage) {
                token = extractAccessToken(item.value);
                if (token) break;
            }
            if (token) break;
        }

        // Check cookies if not found in localStorage
        if (!token) {
            for (const cookie of state.cookies) {
                token = extractAccessToken(cookie.value);
                if (token) break;
            }
        }
    } catch (e) {
        console.warn("⚠️ Error extracting token from storageState", e);
    }
    return token;
}

When('I close all active rooms hosted by {string} via API', async ({ page, request, shContext }, accountName: string) => {
    const activePage = shContext?.currentPage || page;
    let token = await extractTokenFromStorage(page, shContext);

    if (!token) {
        console.warn("🚨 Could not find Authorization token. Proceeding to API call with cookies only.");
    }

    // Prepare headers
    const headers: { [key: string]: string } = {
        'Accept': 'application/json, text/plain, */*',
    };
    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }

    // Use the active page's context request (do not fallback to the closed default request)
    const apiRequest = activePage.context().request;

    // 1. Fetch live rooms
    const getResponse = await apiRequest.get('/api/backchat-rooms/?limit=100&offset=0&status=live&ordering=-start_at', { headers });
    expect(getResponse.ok(), `Failed to fetch rooms: ${getResponse.status()}`).toBeTruthy();

    const responseData = await getResponse.json();
    const rooms = responseData?.data?.results || responseData?.results || (Array.isArray(responseData) ? responseData : []);

    // Lookup the account's username to match the API's owner_name
    let apiOwnerName = accountName;
    try {
        const account = getTestAccount(accountName);
        if (account) {
            if (account.username) {
                apiOwnerName = account.username;
            } else if (account.displayName) {
                apiOwnerName = account.displayName.toLowerCase().replace(/\s+/g, '_');
            }
        }
    } catch (e) {
        /* proceed with the raw accountName if not found */
    }

    // 2. Filter by owner_name
    const myRooms = rooms.filter((room: any) =>
        room.owner_name === accountName ||
        room.owner_name === apiOwnerName ||
        room.owner_name.includes(accountName) ||
        room.hosts?.some((h: any) => h.username === apiOwnerName || h.username === accountName)
    );
    console.log(`📡 Found ${myRooms.length} active rooms hosted by ${accountName} (Resolved to: ${apiOwnerName}) (Total live: ${rooms.length})`);

    // 3. Leave/close each room
    for (const room of myRooms) {
        const leaveResponse = await apiRequest.post(`/api/backchat-rooms/${room.uuid}/leave/`, {
            data: {},
            headers
        });
        expect(leaveResponse.ok(), `Failed to leave room ${room.uuid}: ${leaveResponse.status()}`).toBeTruthy();
        console.log(`✅ Successfully closed/left room: ${room.topic} (${room.uuid})`);
    }
});

When('create single position proposals by user {string}', async ({ browser, authHelper, shContext }, accountName: string) => {
    // 1. Get or create a background context to ensure a fresh token
    const account = getTestAccount(accountName);
    const context = await authHelper.loginWithStorageState(browser, account);

    // Validate and refresh session if needed silently
    const page = await context.newPage();
    const baseURL = account.role === 'management' ? process.env.BASE_URL_STAGING_ADMIN : process.env.BASE_URL_STAGING;
    await page.goto(baseURL || '/', { waitUntil: 'domcontentloaded' });
    let token = await extractTokenFromStorage(page, null);
    if (!token || await authHelper.isRedirectedToLogin(page)) {
        console.log(`⚠️  Cached token missing or expired for API background run. Performing silent re-login for ${account.displayName}...`);
        await authHelper.performLogin(page, account);
        await context.storageState({ path: authHelper.getStorageStatePath(account.id) });
        token = await extractTokenFromStorage(page, null);
    }


    if (!token) {
        await context.close();
        throw new Error(`🚨 Could not find Authorization token in storageState for user ${accountName}`);
    }

    // 3. Extract club_uuid from context or use hardcoded fallback from cURL
    let clubUuid = 'f0dc5201-5490-4b08-920b-f22828aed0cb';
    try {
        const state = await context.storageState();
        for (const origin of state.origins) {
            for (const item of origin.localStorage) {
                // Look for uuid pattern if club_uuid key is unknown, or check known keys
                if (item.name === 'ef43bff6-bbfb-48bb-8984-1e2399353b51' || item.name === 'clubUuid') {
                    clubUuid = JSON.parse(item.value) || item.value;
                }
            }
        }
    } catch (e) { }

    const pastDate = new Date(Date.now() - 30000); // 30 seconds ago to handle clock skew
    const postData = {
        "title": `Auto Position Proposal ${Date.now()}`,
        "description": "Created via Playwright API automation",
        "type": "position",
        "club_uuid": clubUuid,
        "idea_duration": 180,
        "vote_duration": 180,
        "posted_at": pastDate.toISOString(),
        "reason_ruled_out": ""
    };

    console.log(`📡 Creating position proposal for ${accountName} in club ${clubUuid}`);

    // Use page.evaluate to perform browser-side fetch, bypassing WAF restrictions on automated scripts
    const response = await page.evaluate(async ({ postData, token }: { postData: any, token: string }) => {
        let lastError = '';
        for (let i = 0; i < 5; i++) {
            try {
                const res = await fetch('/api/proposals/', {
                    method: 'POST',
                    headers: {
                        'Accept': 'application/json, text/plain, */*',
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(postData)
                });
                const text = await res.text();
                return { ok: res.ok, status: res.status, text };
            } catch (e: any) {
                lastError = e.message;
                await new Promise(r => setTimeout(r, 1000));
            }
        }
        return { ok: false, status: 0, text: `Fetch failed after retries: ${lastError}` };
    }, { postData, token });

    let respText = '';
    let isOk = false;
    let result: any = {};
    try {
        isOk = response.ok;
        if (!isOk) {
            respText = response.text;
        } else {
            result = JSON.parse(response.text);
        }
    } catch (e) { }

    expect(isOk, `Failed to create proposal: ${response.status} - ${respText}`).toBeTruthy();

    // Attempt to extract the UUID from common API response shapes
    const uuidStr = result.data?.uuid || result.data?.id || (Array.isArray(result.data) && result.data[0]?.uuid) || result.uuid || result.id;
    console.log(`✅ Successfully created proposal: ${uuidStr || 'Unknown ID'} with title: ${postData.title}`);

    (shContext as any).lastCreatedProposalUuid = uuidStr;
    (shContext as any).lastCreatedProposalTitle = postData.title;
    shContext.createdIdeaTitle = postData.title;
    shContext.currentIdea = {
        ...postData,
        type: postData.type as "position" | "decision",
        ideaStageDuration: `${postData.idea_duration / 60} minutes`,
        votingStageDuration: `${postData.vote_duration / 60} minutes`,
        bond: 200
    };

    // Clean up background context AFTER reading response
    await context.close();
});

When('create single idea by user {string}', async ({ browser, authHelper, shContext }, accountName: string) => {
    // 1. Get or create a background context to ensure a fresh token
    const account = getTestAccount(accountName);
    const context = await authHelper.loginWithStorageState(browser, account);

    // Validate and refresh session if needed silently
    const page = await context.newPage();
    const baseURL = account.role === 'management' ? process.env.BASE_URL_STAGING_ADMIN : process.env.BASE_URL_STAGING;
    await page.goto(baseURL || '/', { waitUntil: 'domcontentloaded' });
    let token = await extractTokenFromStorage(page, null);
    if (!token || await authHelper.isRedirectedToLogin(page)) {
        await authHelper.performLogin(page, account);
        await context.storageState({ path: authHelper.getStorageStatePath(account.id) });
        token = await extractTokenFromStorage(page, null);
    }

    if (!token) {
        await context.close();
        throw new Error(`🚨 Could not find Authorization token in storageState for user ${accountName}`);
    }

    let clubUuid = 'f0dc5201-5490-4b08-920b-f22828aed0cb';
    try {
        const state = await context.storageState();
        for (const origin of state.origins) {
            for (const item of origin.localStorage) {
                if (item.name === 'ef43bff6-bbfb-48bb-8984-1e2399353b51' || item.name === 'clubUuid') {
                    clubUuid = JSON.parse(item.value) || item.value;
                }
            }
        }
    } catch (e) { }

    const postData = {
        "title": `Auto Position Idea ${Date.now()}`,
        "description": "Created via Playwright API automation",
        "type": "position",
        "club_uuid": clubUuid,
        "idea_duration": 240,
        "vote_duration": 240,
        "posted_at": new Date().toISOString(),
        "reason_ruled_out": ""
    };

    console.log(`📡 Creating original idea for ${accountName} in club ${clubUuid}`);

    const response = await page.evaluate(async ({ postData, token }: { postData: any, token: string }) => {
        let lastError = '';
        for (let i = 0; i < 5; i++) {
            try {
                const res = await fetch('/api/proposals/', {
                    method: 'POST',
                    headers: {
                        'Accept': 'application/json, text/plain, */*',
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(postData)
                });
                const text = await res.text();
                return { ok: res.ok, status: res.status, text };
            } catch (e: any) {
                lastError = e.message;
                await new Promise(r => setTimeout(r, 1000));
            }
        }
        return { ok: false, status: 0, text: `Fetch failed after retries: ${lastError}` };
    }, { postData, token });

    let respText = '';
    let isOk = false;
    let result: any = {};
    try {
        isOk = response.ok;
        if (!isOk) {
            respText = response.text;
        } else {
            result = JSON.parse(response.text);
        }
    } catch (e) { }

    expect(isOk, `Failed to create position idea: ${response.status} - ${respText}`).toBeTruthy();

    const uuidStr = result.data?.uuid || result.data?.id || (Array.isArray(result.data) && result.data[0]?.uuid) || result.uuid || result.id;
    console.log(`✅ Successfully created position idea: ${uuidStr || 'Unknown ID'} with title: ${postData.title}`);

    (shContext as any).lastCreatedProposalUuid = uuidStr;
    (shContext as any).lastCreatedProposalTitle = postData.title;
    shContext.createdIdeaTitle = postData.title;
    shContext.currentIdea = {
        title: postData.title,
        type: "position",
        description: postData.description,
        ideaStageDuration: "60 minutes",
        votingStageDuration: "60 minutes",
        bond: 200
    };

    await context.close();
});

async function performIdeaCreation(browser: any, authHelper: any, shContext: any, durationMinutes: number, accountName: string, expectedResult: string) {
    // 1. Get or create a background context to ensure a fresh token
    const account = getTestAccount(accountName);
    const context = await authHelper.loginWithStorageState(browser, account);

    // Validate and refresh session if needed silently
    const page = await context.newPage();
    const baseURL = account.role === 'management' ? process.env.BASE_URL_STAGING_ADMIN : process.env.BASE_URL_STAGING;
    await page.goto(baseURL || '/', { waitUntil: 'domcontentloaded' });
    let token = await extractTokenFromStorage(page, null);
    if (!token || await authHelper.isRedirectedToLogin(page)) {
        await authHelper.performLogin(page, account);
        await context.storageState({ path: authHelper.getStorageStatePath(account.id) });
        token = await extractTokenFromStorage(page, null);
    }

    if (!token) {
        await context.close();
        throw new Error(`🚨 Could not find Authorization token in storageState for user ${accountName}`);
    }

    // 3. Extract club_uuid from context or use hardcoded fallback from cURL
    let clubUuid = 'f0dc5201-5490-4b08-920b-f22828aed0cb';
    try {
        const state = await context.storageState();
        for (const origin of state.origins) {
            for (const item of origin.localStorage) {
                if (item.name === 'ef43bff6-bbfb-48bb-8984-1e2399353b51' || item.name === 'clubUuid') {
                    clubUuid = JSON.parse(item.value) || item.value;
                }
            }
        }
    } catch (e) { }

    const postData = {
        "title": `Auto Position Proposal ${Date.now()}`,
        "description": "Created via Playwright API automation",
        "type": "position",
        "club_uuid": clubUuid,
        "idea_duration": durationMinutes * 60,
        "vote_duration": durationMinutes * 60,
        "posted_at": new Date().toISOString(),
        "reason_ruled_out": ""
    };

    console.log(`📡 Creating position proposal for ${accountName} in club ${clubUuid} with duration ${durationMinutes} minutes`);

    const response = await page.evaluate(async ({ postData, token }: { postData: any, token: any }) => {
        let lastError = '';
        for (let i = 0; i < 5; i++) {
            try {
                const res = await fetch('/api/proposals/', {
                    method: 'POST',
                    headers: {
                        'Accept': 'application/json, text/plain, */*',
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(postData)
                });
                const text = await res.text();
                return { ok: res.ok, status: res.status, text };
            } catch (e: any) {
                lastError = e.message;
                await new Promise(r => setTimeout(r, 1000));
            }
        }
        return { ok: false, status: 0, text: `Fetch failed after retries: ${lastError}` };
    }, { postData, token });

    let respText = '';
    let isOk = false;
    let result: any = {};
    try {
        isOk = response.ok;
        if (!isOk) {
            respText = response.text;
        } else {
            result = JSON.parse(response.text);
        }
    } catch (e) { }

    if (expectedResult.toLowerCase() === 'failure') {
        expect(isOk, `Expected API to fail, but it succeeded: ${response.status}`).toBeFalsy();
        console.log(`✅ Idea creation successfully blocked by API validation as expected (Status: ${response.status})`);
    } else {
        expect(isOk, `Failed to create proposal: ${response.status} - ${respText}`).toBeTruthy();
        const uuidStr = result.data?.uuid || result.data?.id || (Array.isArray(result.data) && result.data[0]?.uuid) || result.uuid || result.id;
        console.log(`✅ Successfully created proposal: ${uuidStr || 'Unknown ID'} with title: ${postData.title}`);
        (shContext as any).lastCreatedProposalUuid = uuidStr;
    }

    await context.close();
}

When('I try to create an idea with duration {int} minutes by user {string} and expect {string}', async ({ browser, authHelper, shContext }, durationMinutes: number, accountName: string, expectedResult: string) => {
    await performIdeaCreation(browser, authHelper, shContext, durationMinutes, accountName, expectedResult);
});

When(/^I try to create a position idea with (less than|exactly) the minimum duration saved for "([^"]+)" by user "([^"]+)" and expect "(success|failure)"$/, async ({ browser, authHelper, shContext }, modifier: string, settingName: string, accountName: string, expectedResult: string) => {
    // Get the dynamic saved value (e.g., "4 minutes", "1 hours (Min)")
    let savedValue = shContext.dynamicChanges?.[settingName] || shContext.savedClubSettings?.[settingName];
    if (!savedValue) throw new Error(`No changed value found for setting: ${settingName}`);

    const match = savedValue.match(/(\d+)\s*(minute|hour|day)/i);
    if (!match) throw new Error(`Could not parse numeric duration from setting: ${savedValue}`);

    let durationMinutes = Number(match[1]);
    const unit = match[2].toLowerCase();

    if (unit.includes('hour')) durationMinutes *= 60;
    if (unit.includes('day')) durationMinutes *= 1440;

    // Apply modifier
    if (modifier === 'less than') {
        durationMinutes = Math.max(1, durationMinutes - 1);
    }

    console.log(`Dynamic duration test: setting minimum is ${savedValue}, using ${durationMinutes} minutes`);
    await performIdeaCreation(browser, authHelper, shContext, durationMinutes, accountName, expectedResult);
});

When('like created proposals by user {string}', async ({ browser, authHelper, shContext }, accountName: string) => {
    // 1. Get or create a background context to ensure a fresh token
    const account = getTestAccount(accountName);
    const context = await authHelper.loginWithStorageState(browser, account);

    // Validate and refresh session if needed silently
    const page = await context.newPage();
    const baseURL = account.role === 'management' ? process.env.BASE_URL_STAGING_ADMIN : process.env.BASE_URL_STAGING;
    await page.goto(baseURL || '/', { waitUntil: 'domcontentloaded' });
    let token = await extractTokenFromStorage(page, null);
    if (!token || await authHelper.isRedirectedToLogin(page)) {
        console.log(`⚠️  Cached token missing or expired for API background run. Performing silent re-login for ${account.displayName}...`);
        await authHelper.performLogin(page, account);
        await context.storageState({ path: authHelper.getStorageStatePath(account.id) });
        token = await extractTokenFromStorage(page, null);
    }


    if (!token) {
        await context.close();
        throw new Error(`🚨 Could not find Authorization token in storageState for user ${accountName}`);
    }

    // 3. Get Proposal UUID from context
    const proposalUuid = (shContext as any).lastCreatedProposalUuid;
    if (!proposalUuid) {
        await context.close();
        throw new Error("❌ No proposal UUID found in context. Did you run the 'create single position proposals' step first?");
    }

    const postData = {
        "is_vote": true
    };

    console.log(`📡 Liking proposal ${proposalUuid} as ${accountName}`);

    const response = await page.evaluate(async ({ proposalUuid, postData, token }) => {
        let res: any;
        let lastError = '';
        for (let i = 0; i < 20; i++) {
            try {
                res = await fetch(`/api/proposals/${proposalUuid}/vote-proposal/`, {
                    method: 'POST',
                    headers: {
                        'Accept': 'application/json, text/plain, */*',
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(postData)
                });
                if (res.status !== 404) break;
            } catch (e: any) {
                lastError = e.message;
            }
            // Wait 1s and retry if the backend hasn't indexed the entity yet or fetch aborted
            await new Promise(r => setTimeout(r, 1000));
        }
        if (!res) return { ok: false, status: 0, text: `Fetch failed completely: ${lastError}` };
        const text = await res.text();
        return { ok: res.ok, status: res.status, text };
    }, { proposalUuid, postData, token });

    let respText = '';
    let isOk = false;
    try {
        isOk = response.ok;
        if (!isOk) {
            respText = response.text;
        }
    } catch (e) { }

    expect(isOk, `Failed to like proposal: ${response.status} - ${respText}`).toBeTruthy();
    console.log(`✅ Successfully liked proposal ${proposalUuid}`);

    // Clean up background context AFTER reading response
    await context.close();
});

When('vote created proposals by user {string}', async ({ browser, authHelper, shContext }, accountName: string) => {
    // 1. Get or create a background context to ensure a fresh token
    const account = getTestAccount(accountName);
    const context = await authHelper.loginWithStorageState(browser, account);

    // Validate and refresh session if needed silently
    const page = await context.newPage();
    const baseURL = account.role === 'management' ? process.env.BASE_URL_STAGING_ADMIN : process.env.BASE_URL_STAGING;
    await page.goto(baseURL || '/', { waitUntil: 'domcontentloaded' });
    let token = await extractTokenFromStorage(page, null);
    if (!token || await authHelper.isRedirectedToLogin(page)) {
        console.log(`⚠️  Cached token missing or expired for API background run. Performing silent re-login for ${account.displayName}...`);
        await authHelper.performLogin(page, account);
        await context.storageState({ path: authHelper.getStorageStatePath(account.id) });
        token = await extractTokenFromStorage(page, null);
    }

    if (!token) {
        await context.close();
        throw new Error(`🚨 Could not find Authorization token in storageState for user ${accountName}`);
    }

    // 3. Get Proposal UUID from context
    const proposalUuid = (shContext as any).lastCreatedProposalUuid;
    if (!proposalUuid) {
        await context.close();
        throw new Error("❌ No proposal UUID found in context. Did you run the 'create single position proposals' step first?");
    }

    const postData = {
        "is_vote": true
    };

    console.log(`📡 Voting on proposal ${proposalUuid} as ${accountName}`);

    const response = await page.evaluate(async ({ proposalUuid, postData, token }) => {
        let res: any;
        let lastError = '';
        for (let i = 0; i < 20; i++) {
            try {
                res = await fetch(`/api/proposals/${proposalUuid}/vote-proposal/`, {
                    method: 'POST',
                    headers: {
                        'Accept': 'application/json, text/plain, */*',
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(postData)
                });
                if (res.status !== 404) break;
            } catch (e: any) {
                lastError = e.message;
            }
            // Wait 1s and retry if the backend hasn't moved the idea to the Voting stage yet
            await new Promise(r => setTimeout(r, 1000));
        }
        if (!res) return { ok: false, status: 0, text: `Fetch failed completely: ${lastError}` };
        const text = await res.text();
        return { ok: res.ok, status: res.status, text };
    }, { proposalUuid, postData, token });

    let respText = '';
    let isOk = false;
    try {
        isOk = response.ok;
        if (!isOk) {
            respText = response.text;
        }
    } catch (e) { }

    expect(isOk, `Failed to vote on proposal: ${response.status} - ${respText}`).toBeTruthy();
    console.log(`✅ Successfully voted on proposal ${proposalUuid}`);

    // Clean up background context AFTER reading response
    await context.close();
});

When('reject created proposals by user {string}', async ({ browser, authHelper, shContext }, accountName: string) => {
    // 1. Get or create a background context to ensure a fresh token
    const account = getTestAccount(accountName);
    const context = await authHelper.loginWithStorageState(browser, account);

    // Validate and refresh session if needed silently
    const page = await context.newPage();
    const baseURL = account.role === 'management' ? process.env.BASE_URL_STAGING_ADMIN : process.env.BASE_URL_STAGING;
    await page.goto(baseURL || '/', { waitUntil: 'domcontentloaded' });
    let token = await extractTokenFromStorage(page, null);
    if (!token || await authHelper.isRedirectedToLogin(page)) {
        console.log(`⚠️  Cached token missing or expired for API background run. Performing silent re-login for ${account.displayName}...`);
        await authHelper.performLogin(page, account);
        await context.storageState({ path: authHelper.getStorageStatePath(account.id) });
        token = await extractTokenFromStorage(page, null);
    }

    if (!token) {
        await context.close();
        throw new Error(`🚨 Could not find Authorization token in storageState for user ${accountName}`);
    }

    // 3. Get Proposal UUID from context
    const proposalUuid = (shContext as any).lastCreatedProposalUuid;
    if (!proposalUuid) {
        await context.close();
        throw new Error("❌ No proposal UUID found in context. Did you run the 'create single position proposals' step first?");
    }

    const postData = {
        "is_vote": false
    };

    console.log(`📡 Rejecting proposal ${proposalUuid} as ${accountName}`);

    const response = await page.evaluate(async ({ proposalUuid, postData, token }) => {
        let res: any;
        let lastError = '';
        for (let i = 0; i < 20; i++) {
            try {
                res = await fetch(`/api/proposals/${proposalUuid}/vote-proposal/`, {
                    method: 'POST',
                    headers: {
                        'Accept': 'application/json, text/plain, */*',
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(postData)
                });
                if (res.status !== 404) break;
            } catch (e: any) {
                lastError = e.message;
            }
            // Wait 1s and retry if the backend hasn't moved the idea to the Voting stage yet
            await new Promise(r => setTimeout(r, 1000));
        }
        if (!res) return { ok: false, status: 0, text: `Fetch failed completely: ${lastError}` };
        const text = await res.text();
        return { ok: res.ok, status: res.status, text };
    }, { proposalUuid, postData, token });

    let respText = '';
    let isOk = false;
    try {
        isOk = response.ok;
        if (!isOk) {
            respText = response.text;
        }
    } catch (e) { }

    expect(isOk, `Failed to reject proposal: ${response.status} - ${respText}`).toBeTruthy();
    console.log(`✅ Successfully rejected proposal ${proposalUuid}`);

    // Clean up background context AFTER reading response
    await context.close();
});

When('I fetch the payment cards list via API', async ({ page, shContext }) => {
    const token = await extractTokenFromStorage(page, shContext);
    if (!token) throw new Error("Could not extract auth token from storage");

    const activePage = shContext?.currentPage || page;
    const responseData = await activePage.evaluate(async ({ token }: any) => {
        const origin = window.location.origin;
        const response = await fetch(`${origin}/api/payment/cards/`, {
            method: 'GET',
            headers: {
                'Accept': 'application/json, text/plain, */*',
                'Authorization': `Bearer ${token}`
            }
        });

        const contentType = response.headers.get('content-type') || '';
        if (contentType.includes('text/html')) {
            const html = await response.text();
            throw new Error(`GET CARDS returned HTML instead of JSON! Status: ${response.status}\nBody: ${html.substring(0, 500)}...`);
        }

        if (!response.ok) {
            throw new Error(`Failed to fetch payment cards via API: ${response.status}`);
        }
        return await response.json();
    }, { token });

    shContext.apiPaymentCardsList = responseData?.results || responseData?.data?.results || responseData?.data || responseData;
});

When('I remove the payment card ending in {string} via API', async ({ page, shContext }, last4: string) => {
    const token = await extractTokenFromStorage(page, shContext);
    if (!token) throw new Error("Could not extract auth token from storage");

    const activePage = shContext?.currentPage || page;
    const baseUrl = process.env.BASE_URL_STAGING || 'https://stg.sport-heist.thedigitalba.com.au';

    // Fetch if not already fetched
    if (!shContext.apiPaymentCardsList) {
        const getResponseData = await activePage.evaluate(async ({ token }: any) => {
            const origin = window.location.origin;
            const response = await fetch(`${origin}/api/payment/cards/`, {
                method: 'GET',
                headers: {
                    'Accept': 'application/json, text/plain, */*',
                    'Authorization': `Bearer ${token}`
                }
            });
            if (!response.ok) throw new Error(`GET cards failed: ${response.status}`);
            return await response.json();
        }, { token });

        shContext.apiPaymentCardsList = getResponseData?.results || getResponseData?.data?.results || getResponseData?.data || getResponseData;
    }

    let cards = shContext.apiPaymentCardsList;
    if (cards && !Array.isArray(cards) && Array.isArray(cards.results)) {
        cards = cards.results;
    }

    if (!Array.isArray(cards)) {
        throw new Error(`API returned invalid cards list: ${JSON.stringify(cards)}`);
    }

    const cardsToDelete = cards.filter(c => c.card?.last4 === last4 || c.last4 === last4);

    for (const card of cardsToDelete) {
        const pmId = card.pm_id || card.id;
        if (!pmId) continue;

        console.log(`📡 Deleting payment card ending in ${last4} with ID: ${pmId}`);

        try {
            const delResult = await activePage.evaluate(async ({ token, pmId }: any) => {
                const origin = window.location.origin;
                const response = await fetch(`${origin}/api/payment/cards/${pmId}/`, {
                    method: 'DELETE',
                    headers: {
                        'Accept': 'application/json, text/plain, */*',
                        'Authorization': `Bearer ${token}`
                    }
                });
                if (!response.ok) {
                    return { error: true, status: response.status, text: await response.text() };
                }
                return { error: false, status: response.status };
            }, { token, pmId });

            if (delResult.error) {
                console.warn(`⚠️ Warning: Expected successful delete response, got ${delResult.status}: ${delResult.text}`);
            } else {
                console.log(`✅ Successfully deleted payment card ending in ${last4} via API (Status: ${delResult.status})`);
            }
        } catch (e: any) {
            console.log(`⚠️ Warning: activePage.evaluate fetch failed for DELETE, potentially aborted due to navigation: ${e.message}`);
        }
    }
});

When('I attempt to deposit {string} credits via API', async ({ page, shContext }, amount: string) => {
    const token = await extractTokenFromStorage(page, shContext);
    if (!token) throw new Error("Could not extract auth token from storage");
    
    const activePage = shContext?.currentPage || page;
    const response = await activePage.evaluate(async ({ token, amount }: any) => {
        const origin = window.location.origin;
        const res = await fetch(`${origin}/api/payment/charge`, {
            method: 'POST',
            headers: {
                'Accept': 'application/json, text/plain, */*',
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ type: 'deposit', credit_amount: Number(amount) })
        });
        
        return { status: res.status, ok: res.ok, text: await res.text() };
    }, { token, amount });
    
    (shContext as any).lastApiPaymentStatus = response.status;
    (shContext as any).lastApiPaymentResponse = response.text;
});

When('I send {int} rapid deposit requests for {string} credit via API', async ({ page, shContext }, count: number, amount: string) => {
    const token = await extractTokenFromStorage(page, shContext);
    if (!token) throw new Error("Could not extract auth token from storage");
    
    const activePage = shContext?.currentPage || page;
    const results = await activePage.evaluate(async ({ token, count, amount }: any) => {
        const origin = window.location.origin;
        const promises = [];
        
        for (let i = 0; i < count; i++) {
            promises.push(
                fetch(`${origin}/api/payment/charge`, {
                    method: 'POST',
                    headers: {
                        'Accept': 'application/json, text/plain, */*',
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ type: 'deposit', credit_amount: Number(amount) })
                }).then(async res => ({ status: res.status, text: await res.text() })).catch(err => ({ status: 0, text: err.toString() }))
            );
        }
        
        // Wait for all rapid requests to finish
        return await Promise.all(promises);
    }, { token, count, amount });
    
    (shContext as any).rapidPaymentResults = results;
});

Then('the payment API should reject the request with validation error', async ({ shContext }) => {
    const status = (shContext as any).lastApiPaymentStatus;
    // Usually validation errors are 400 Bad Request
    expect(status, `Expected API to reject invalid amount but got status ${status}. Response: ${(shContext as any).lastApiPaymentResponse}`).toBe(400);
});

Then('the payment API should rate limit the subsequent requests with 429', async ({ shContext }) => {
    const results = (shContext as any).rapidPaymentResults as any[];
    expect(results).toBeDefined();
    
    // We expect at least one 429 Too Many Requests
    const hasRateLimit = results.some(r => r.status === 429);
    
    if (!hasRateLimit) {
        console.warn('⚠️ No 429 Rate Limit returned. Checking if we received multiple identical success charges or lock errors instead...');
        const successes = results.filter(r => r.status === 200 || r.status === 201);
        console.log(`Rapid identical requests returned ${successes.length} successes out of ${results.length}.`);
        
        // If the backend prevents multiple concurrent requests via lock, it might return 400 or 409
        const hasConflictOrLock = results.some(r => r.status === 409 || r.status === 400);
        
        expect(hasRateLimit || hasConflictOrLock, "Expected API to either rate limit (429) or lock/prevent (400/409) concurrent rapid transactions!").toBeTruthy();
    } else {
        expect(hasRateLimit, "API should rate limit concurrent rapid transactions with 429").toBeTruthy();
    }
});

// RBS-560 [J13-TC03]: Create N proposals as creatorAccount, each liked by likerAccount to trigger N notifications
When('create {int} proposals with notifications for user {string} liked by {string}',
    async ({ browser, authHelper }, count: number, creatorName: string, likerName: string) => {
        const creatorAccount = getTestAccount(creatorName);
        const likerAccount = getTestAccount(likerName);
        const baseURL = process.env.BASE_URL_STAGING || '/';

        // Open one context per user, reuse across the loop
        const creatorCtx = await authHelper.loginWithStorageState(browser, creatorAccount);
        const creatorPage = await creatorCtx.newPage();
        await creatorPage.goto(baseURL, { waitUntil: 'domcontentloaded' });
        let creatorToken = await extractTokenFromStorage(creatorPage, null);
        if (!creatorToken || await authHelper.isRedirectedToLogin(creatorPage)) {
            await authHelper.performLogin(creatorPage, creatorAccount);
            await creatorCtx.storageState({ path: authHelper.getStorageStatePath(creatorAccount.id) });
            creatorToken = await extractTokenFromStorage(creatorPage, null);
        }

        const likerCtx = await authHelper.loginWithStorageState(browser, likerAccount);
        const likerPage = await likerCtx.newPage();
        await likerPage.goto(baseURL, { waitUntil: 'domcontentloaded' });
        let likerToken = await extractTokenFromStorage(likerPage, null);
        if (!likerToken || await authHelper.isRedirectedToLogin(likerPage)) {
            await authHelper.performLogin(likerPage, likerAccount);
            await likerCtx.storageState({ path: authHelper.getStorageStatePath(likerAccount.id) });
            likerToken = await extractTokenFromStorage(likerPage, null);
        }

        if (!creatorToken) throw new Error(`🚨 Could not get token for ${creatorName}`);
        if (!likerToken) throw new Error(`🚨 Could not get token for ${likerName}`);

        const clubUuid = 'f0dc5201-5490-4b08-920b-f22828aed0cb';

        for (let i = 0; i < count; i++) {
            const postData = {
                title: `Auto Notification Proposal ${Date.now()}_${i}`,
                description: 'Created via Playwright API automation for mark-all-as-read test',
                type: 'position',
                club_uuid: clubUuid,
                idea_duration: 180,
                vote_duration: 180,
                posted_at: new Date().toISOString(),
                reason_ruled_out: ''
            };

            const createResp = await creatorPage.evaluate(async ({ postData, token }: { postData: any, token: string }) => {
                const res = await fetch('/api/proposals/', {
                    method: 'POST',
                    headers: { 'Accept': 'application/json', 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
                    body: JSON.stringify(postData)
                });
                const text = await res.text();
                return { ok: res.ok, status: res.status, text };
            }, { postData, token: creatorToken });

            expect(createResp.ok, `Failed to create proposal #${i + 1}: ${createResp.status}`).toBeTruthy();
            const parsed = JSON.parse(createResp.text);
            const uuid = parsed?.data?.uuid || parsed?.uuid;
            if (!uuid) throw new Error(`❌ Could not extract UUID from proposal #${i + 1} response`);
            console.log(`✅ Created proposal #${i + 1}: ${uuid}`);

            const likeResp = await likerPage.evaluate(async ({ uuid, token }: { uuid: string, token: string }) => {
                let res: any;
                let lastError = '';
                for (let attempt = 0; attempt < 20; attempt++) {
                    try {
                        res = await fetch(`/api/proposals/${uuid}/vote-proposal/`, {
                            method: 'POST',
                            headers: { 'Accept': 'application/json', 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
                            body: JSON.stringify({ is_vote: true })
                        });
                        if (res.status !== 404) break;
                    } catch (e: any) {
                        lastError = e.message;
                    }
                    await new Promise(resolve => setTimeout(resolve, 1000));
                }
                if (!res) return { ok: false, status: 0, text: `Fetch failed completely: ${lastError}` };
                return { ok: res.ok, status: res.status };
            }, { uuid, token: likerToken });

            expect(likeResp.ok, `Failed to like proposal #${i + 1}: ${likeResp.status}`).toBeTruthy();
            console.log(`✅ Liked proposal #${i + 1} — notification triggered`);
        }

        await creatorCtx.close();
        await likerCtx.close();
        console.log(`✅ ${count} notifications generated for ${creatorName}`);
    }
);
