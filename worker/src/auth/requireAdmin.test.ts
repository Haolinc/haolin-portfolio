import { env } from "cloudflare:test";
import { Hono } from "hono";
import { beforeAll, describe, expect, it } from "vitest";
import type { ApiErrorBody } from "../../../shared/contentTypes";
import { createTestSigner, TEST_ADMIN_EMAIL, TEST_AUDIENCE, TEST_TEAM_DOMAIN, type TestSigner } from "../../test/accessTokens";
import type { AppEnv } from "../appTypes";
import type { Env } from "../env";
import { respondWithError } from "../http/errorHandling";
import { LOCAL_DEVELOPER_EMAIL, requireAdmin } from "./requireAdmin";

let signer: TestSigner;

beforeAll(async () => {
    signer = await createTestSigner();
});

function protectedApp(): Hono<AppEnv> {
    const app = new Hono<AppEnv>();
    app.use("*", requireAdmin(() => signer.signingKeys));
    app.get("/whoami", context => context.json({ email: context.get("adminEmail") }));
    app.onError(respondWithError);
    return app;
}

function envWith(overrides: Partial<Env>): Env {
    return { ...env, ACCESS_TEAM_DOMAIN: TEST_TEAM_DOMAIN, ACCESS_AUD: TEST_AUDIENCE, ADMIN_AUTH_DISABLED: "", ...overrides };
}

async function callWhoami(headers: Record<string, string> = {}, envOverrides: Partial<Env> = {}) {
    const response = await protectedApp().request("/whoami", { headers }, envWith(envOverrides));
    return { status: response.status, body: await response.json() as { email?: string } & Partial<ApiErrorBody> };
}

describe("requireAdmin", () => {
    it("lets a valid token from the header through and exposes the email", async () => {
        const token = await signer.signToken();

        const { status, body } = await callWhoami({ "Cf-Access-Jwt-Assertion": token });

        expect(status).toBe(200);
        expect(body.email).toBe(TEST_ADMIN_EMAIL);
    });

    it("falls back to the CF_Authorization cookie", async () => {
        const token = await signer.signToken();

        const { status } = await callWhoami({ Cookie: `other=1; CF_Authorization=${token}` });

        expect(status).toBe(200);
    });

    it("rejects a request without a token", async () => {
        const { status, body } = await callWhoami();

        expect(status).toBe(401);
        expect(body.error?.code).toBe("unauthorized");
    });

    it("rejects an invalid token", async () => {
        const token = await signer.signToken({ audience: "another-app" });

        const { status } = await callWhoami({ "Cf-Access-Jwt-Assertion": token });

        expect(status).toBe(401);
    });

    it("skips the check when ADMIN_AUTH_DISABLED is exactly \"true\"", async () => {
        const { status, body } = await callWhoami({}, { ADMIN_AUTH_DISABLED: "true", ACCESS_AUD: "" });

        expect(status).toBe(200);
        expect(body.email).toBe(LOCAL_DEVELOPER_EMAIL);
    });

    it.each(["1", "TRUE", "yes", " true"])("keeps auth on when ADMIN_AUTH_DISABLED is %j", async flagValue => {
        const { status } = await callWhoami({}, { ADMIN_AUTH_DISABLED: flagValue });

        expect(status).toBe(401);
    });

    it("fails closed with auth_not_configured when the audience is missing", async () => {
        const token = await signer.signToken();

        const { status, body } = await callWhoami({ "Cf-Access-Jwt-Assertion": token }, { ACCESS_AUD: "" });

        expect(status).toBe(500);
        expect(body.error?.code).toBe("auth_not_configured");
    });
});
