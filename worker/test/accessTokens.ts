// Signs Cloudflare Access style tokens with a local key pair so auth tests never touch the network.
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from "jose";
import type { SigningKeyResolver } from "../src/auth/accessToken";

export const TEST_TEAM_DOMAIN = "https://test-team.cloudflareaccess.com";
export const TEST_AUDIENCE = "test-audience-tag";
export const TEST_ADMIN_EMAIL = "owner@example.com";

const KEY_ID = "test-key";

export interface TestSigner {
    signingKeys: SigningKeyResolver;
    signToken(options?: TokenOptions): Promise<string>;
}

export interface TokenOptions {
    email?: string | null;
    audience?: string;
    issuer?: string;
    expiresAt?: number;
}

export async function createTestSigner(): Promise<TestSigner> {
    const { publicKey, privateKey } = await generateKeyPair("RS256");
    const publicJwk = { ...(await exportJWK(publicKey)), kid: KEY_ID, alg: "RS256" };

    return {
        signingKeys: createLocalJWKSet({ keys: [publicJwk] }),
        async signToken({ email = TEST_ADMIN_EMAIL, audience = TEST_AUDIENCE, issuer = TEST_TEAM_DOMAIN, expiresAt }: TokenOptions = {}) {
            const payload = email === null ? {} : { email };
            return new SignJWT(payload)
                .setProtectedHeader({ alg: "RS256", kid: KEY_ID })
                .setIssuer(issuer)
                .setAudience(audience)
                .setIssuedAt()
                .setExpirationTime(expiresAt ?? "1h")
                .sign(privateKey);
        },
    };
}
