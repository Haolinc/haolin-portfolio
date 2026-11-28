import { env } from "cloudflare:test";
import { createApp } from "../src/app";
import type { Env } from "../src/env";
import { createTestSigner, TEST_AUDIENCE, TEST_TEAM_DOMAIN, type TestSigner } from "./accessTokens";

/** A fake static assets binding that serves a 404 page at /404 and records which paths it was asked for. */
export function fakeAssets(): Fetcher & { requestedPaths: string[] } {
    const requestedPaths: string[] = [];
    return {
        requestedPaths,
        fetch: async (input: RequestInfo | URL) => {
            const url = new URL(input instanceof Request ? input.url : input.toString());
            requestedPaths.push(url.pathname);
            if (url.pathname === "/404")
                return new Response("<h1>404 page</h1>", { status: 200, headers: { "Content-Type": "text/html" } });
            return new Response(null, { status: 404 });
        },
        connect: () => { throw new Error("not used"); },
    } as unknown as Fetcher & { requestedPaths: string[] };
}

export interface TestApp {
    signer: TestSigner;
    assets: ReturnType<typeof fakeAssets>;
    /** Sends a request as an anonymous visitor. */
    request(path: string, init?: RequestInit): Promise<Response>;
    /** Sends a request with a valid Access token. */
    requestAsAdmin(path: string, init?: RequestInit): Promise<Response>;
}

export async function createTestApp(envOverrides: Partial<Env> = {}): Promise<TestApp> {
    const signer = await createTestSigner();
    const assets = fakeAssets();
    const app = createApp({ signingKeysForTeam: () => signer.signingKeys });
    const testEnv: Env = {
        ...env,
        ASSETS: assets,
        ACCESS_TEAM_DOMAIN: TEST_TEAM_DOMAIN,
        ACCESS_AUD: TEST_AUDIENCE,
        ADMIN_AUTH_DISABLED: "",
        CORS_ALLOWED_ORIGINS: "",
        MEDIA_BASE_URL: "",
        ...envOverrides,
    };

    const request = async (path: string, init: RequestInit = {}) => app.request(path, init, testEnv);

    return {
        signer,
        assets,
        request,
        async requestAsAdmin(path, init = {}) {
            const headers = new Headers(init.headers);
            headers.set("Cf-Access-Jwt-Assertion", await signer.signToken());
            return request(path, { ...init, headers });
        },
    };
}

export function jsonBody(body: unknown, method = "POST"): RequestInit {
    return { method, body: JSON.stringify(body), headers: { "Content-Type": "application/json" } };
}
