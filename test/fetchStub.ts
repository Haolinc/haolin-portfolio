import { vi } from "vitest";

export function jsonResponse(body: unknown, status = 200): Response {
    return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

export function apiErrorResponse(status: number, code: string, message = "Failed", details?: unknown[]): Response {
    return jsonResponse({ error: { code, message, ...(details ? { details } : {}) } }, status);
}

type FetchHandler = (url: string, init: RequestInit) => Response | Promise<Response>;

/** Replaces the global fetch for one test. The setup file restores it afterwards. */
export function stubFetch(handler: FetchHandler) {
    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => Promise.resolve(handler(String(input), init ?? {})));
    vi.stubGlobal("fetch", fetchMock);
    return fetchMock;
}

type RouteHandler = (init: RequestInit) => Response | Promise<Response>;

/**
 * Answers requests by "METHOD /path" (for example "POST /api/admin/timeline"), and 404 for anything else.
 * Handlers run on every call, so they can return different answers over time.
 */
export function stubFetchRoutes(routes: Record<string, RouteHandler>) {
    return stubFetch((url, init) => {
        const path = new URL(url, "http://localhost").pathname;
        const method = (init.method ?? "GET").toUpperCase();
        const respond = routes[`${method} ${path}`];
        return respond ? respond(init) : apiErrorResponse(404, "not_found", `No stub for ${method} ${path}`);
    });
}

/** The parsed JSON body of the first request sent to "METHOD /path". */
export function sentJson(fetchMock: ReturnType<typeof stubFetch>, method: string, path: string): unknown {
    const call = fetchMock.mock.calls.find(([url, init]) =>
        new URL(String(url), "http://localhost").pathname === path && (init?.method ?? "GET") === method
    );
    if (!call)
        throw new Error(`No ${method} ${path} request was sent`);
    return JSON.parse(String(call[1]?.body));
}

export function requestsTo(fetchMock: ReturnType<typeof stubFetch>, method: string, path: string): number {
    return fetchMock.mock.calls.filter(([url, init]) =>
        new URL(String(url), "http://localhost").pathname === path && (init?.method ?? "GET") === method
    ).length;
}
