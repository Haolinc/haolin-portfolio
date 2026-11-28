import { beforeAll, describe, expect, it } from "vitest";
import { createTestSigner, TEST_ADMIN_EMAIL, TEST_AUDIENCE, TEST_TEAM_DOMAIN, type TestSigner } from "../../test/accessTokens";
import { AuthNotConfiguredError, UnauthorizedError } from "../http/apiErrors";
import { readAccessSettings, verifyAccessToken } from "./accessToken";

const settings = { teamDomain: TEST_TEAM_DOMAIN, audience: TEST_AUDIENCE };

describe("readAccessSettings", () => {
    it("returns trimmed settings", () => {
        expect(readAccessSettings(" https://team.cloudflareaccess.com/ ", " aud ")).toEqual({
            teamDomain: "https://team.cloudflareaccess.com",
            audience: "aud",
        });
    });

    it("adds https when the team domain has no protocol", () => {
        expect(readAccessSettings("team.cloudflareaccess.com", "aud").teamDomain).toBe("https://team.cloudflareaccess.com");
    });

    it.each([
        [undefined, "aud"],
        ["https://team.cloudflareaccess.com", undefined],
        ["", "aud"],
        ["https://team.cloudflareaccess.com", "   "],
    ])("fails closed when a setting is missing (%j, %j)", (teamDomain, audience) => {
        expect(() => readAccessSettings(teamDomain, audience)).toThrow(AuthNotConfiguredError);
    });
});

describe("verifyAccessToken", () => {
    let signer: TestSigner;

    beforeAll(async () => {
        signer = await createTestSigner();
    });

    it("returns the email from a valid token", async () => {
        const token = await signer.signToken();

        await expect(verifyAccessToken(token, settings, signer.signingKeys)).resolves.toEqual({ email: TEST_ADMIN_EMAIL });
    });

    it("rejects a token for another application", async () => {
        const token = await signer.signToken({ audience: "another-app" });

        await expect(verifyAccessToken(token, settings, signer.signingKeys)).rejects.toThrow(UnauthorizedError);
    });

    it("rejects a token from another team", async () => {
        const token = await signer.signToken({ issuer: "https://other-team.cloudflareaccess.com" });

        await expect(verifyAccessToken(token, settings, signer.signingKeys)).rejects.toThrow(UnauthorizedError);
    });

    it("rejects an expired token", async () => {
        const anHourAgo = Math.floor(Date.now() / 1000) - 3600;
        const token = await signer.signToken({ expiresAt: anHourAgo });

        await expect(verifyAccessToken(token, settings, signer.signingKeys)).rejects.toThrow(UnauthorizedError);
    });

    it("rejects a token signed by a different key", async () => {
        const otherSigner = await createTestSigner();
        const token = await otherSigner.signToken();

        await expect(verifyAccessToken(token, settings, signer.signingKeys)).rejects.toThrow(UnauthorizedError);
    });

    it("rejects a token without an email", async () => {
        const token = await signer.signToken({ email: null });

        await expect(verifyAccessToken(token, settings, signer.signingKeys)).rejects.toThrow(UnauthorizedError);
    });

    it("rejects text that is not a token", async () => {
        await expect(verifyAccessToken("not-a-jwt", settings, signer.signingKeys)).rejects.toThrow(UnauthorizedError);
    });
});
