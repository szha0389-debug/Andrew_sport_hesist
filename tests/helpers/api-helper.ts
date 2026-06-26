import { request, APIRequestContext } from '@playwright/test';

/**
 * API Testing Helper
 * Provides utilities for making API calls and validating responses
 */

export interface ApiResponse {
    status: number;
    statusText: string;
    headers: { [key: string]: string };
    body: any;
    ok: boolean;
}

/**
 * Create API Request Context
 * @param baseURL - Base URL for API
 * @param headers - Optional default headers
 */
export async function createApiContext(baseURL?: string, headers?: { [key: string]: string }): Promise<APIRequestContext> {
    const apiBaseURL = baseURL || process.env.BASE_URL_STAGING || 'https://stg.sport-heist.thedigitalba.com.au';

    return await request.newContext({
        baseURL: apiBaseURL,
        extraHTTPHeaders: {
            'Content-Type': 'application/json',
            ...headers,
        },
    });
}

/**
 * Make GET request
 */
export async function apiGet(
    apiContext: APIRequestContext,
    endpoint: string,
    options?: { headers?: { [key: string]: string }; params?: { [key: string]: any } }
): Promise<ApiResponse> {
    const response = await apiContext.get(endpoint, {
        headers: options?.headers,
        params: options?.params,
    });

    return await parseResponse(response);
}

/**
 * Make POST request
 */
export async function apiPost(
    apiContext: APIRequestContext,
    endpoint: string,
    data?: any,
    options?: { headers?: { [key: string]: string }; timeout?: number }
): Promise<ApiResponse> {
    const response = await apiContext.post(endpoint, {
        data,
        headers: options?.headers,
        timeout: options?.timeout,
    });

    return await parseResponse(response);
}

/**
 * Make PUT request
 */
export async function apiPut(
    apiContext: APIRequestContext,
    endpoint: string,
    data?: any,
    options?: { headers?: { [key: string]: string } }
): Promise<ApiResponse> {
    const response = await apiContext.put(endpoint, {
        data,
        headers: options?.headers,
    });

    return await parseResponse(response);
}

/**
 * Make PATCH request
 */
export async function apiPatch(
    apiContext: APIRequestContext,
    endpoint: string,
    data?: any,
    options?: { headers?: { [key: string]: string } }
): Promise<ApiResponse> {
    const response = await apiContext.patch(endpoint, {
        data,
        headers: options?.headers,
    });

    return await parseResponse(response);
}

/**
 * Make DELETE request
 */
export async function apiDelete(
    apiContext: APIRequestContext,
    endpoint: string,
    options?: { headers?: { [key: string]: string } }
): Promise<ApiResponse> {
    const response = await apiContext.delete(endpoint, {
        headers: options?.headers,
    });

    return await parseResponse(response);
}

/**
 * Parse API response
 */
async function parseResponse(response: any): Promise<ApiResponse> {
    let body: any;

    try {
        const contentType = response.headers()['content-type'] || '';
        if (contentType.includes('application/json')) {
            body = await response.json();
        } else {
            body = await response.text();
        }
    } catch (error) {
        body = null;
    }

    return {
        status: response.status(),
        statusText: response.statusText(),
        headers: response.headers(),
        body,
        ok: response.ok(),
    };
}

/**
 * Validate response status
 */
export function expectStatus(response: ApiResponse, expectedStatus: number) {
    if (response.status !== expectedStatus) {
        throw new Error(
            `Expected status ${expectedStatus}, but got ${response.status}. ` +
            `Response: ${JSON.stringify(response.body, null, 2)}`
        );
    }
}

/**
 * Validate response contains field
 */
export function expectField(response: ApiResponse, fieldPath: string, expectedValue?: any) {
    const value = getNestedValue(response.body, fieldPath);

    if (value === undefined) {
        throw new Error(`Field "${fieldPath}" not found in response: ${JSON.stringify(response.body, null, 2)}`);
    }

    if (expectedValue !== undefined && value !== expectedValue) {
        throw new Error(
            `Field "${fieldPath}" has value "${value}", expected "${expectedValue}"`
        );
    }
}

/**
 * Get nested value from object using dot notation
 */
function getNestedValue(obj: any, path: string): any {
    return path.split('.').reduce((current, key) => current?.[key], obj);
}

/**
 * Validate response matches schema
 */
export function expectSchema(response: ApiResponse, schema: { [key: string]: string }) {
    for (const [field, type] of Object.entries(schema)) {
        const value = getNestedValue(response.body, field);
        const actualType = Array.isArray(value) ? 'array' : typeof value;

        if (actualType !== type) {
            throw new Error(
                `Field "${field}" has type "${actualType}", expected "${type}"`
            );
        }
    }
}

/**
 * Log API response (for debugging)
 * Redacts sensitive fields (tokens, passwords) to prevent credential leaks
 */
export function logResponse(response: ApiResponse, endpoint: string) {
    console.log(`\n📡 API Response: ${endpoint}`);
    console.log(`Status: ${response.status} ${response.statusText}`);
    
    // Redact sensitive data before logging
    const safeBody = redactSensitiveData(response.body);
    console.log(`Body:`, JSON.stringify(safeBody, null, 2));
}

/**
 * Redact sensitive fields from response body
 */
function redactSensitiveData(data: any): any {
    if (!data || typeof data !== 'object') return data;
    
    const sensitiveKeys = ['token', 'access', 'refresh', 'password', 'jwt', 'bearer', 'authorization'];
    const redacted = Array.isArray(data) ? [...data] : { ...data };
    
    for (const key in redacted) {
        const lowerKey = key.toLowerCase();
        if (sensitiveKeys.some(sk => lowerKey.includes(sk))) {
            redacted[key] = '[REDACTED]';
        } else if (typeof redacted[key] === 'object' && redacted[key] !== null) {
            redacted[key] = redactSensitiveData(redacted[key]);
        }
    }
    
    return redacted;
}
