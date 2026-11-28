// Verifies Cloudflare Access tokens. See https://developers.cloudflare.com/cloudflare-one/identity/authorization-cookie/validating-json/
import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from "jose";
import { AuthNotConfiguredError, UnauthorizedError } from "../http/apiErrors";

export interface AccessSettings {
    /** Token issuer, for example https://your-team.cloudflareaccess.com */
    teamDomain: string;
    /** Application Audience (AUD) tag of the Access application. */
    audience: string;
}

/** Finds the public key that signed a token. Real requests use the team's JWKS, tests use a local key. */
export type SigningKeyResolver = JWTVerifyGetKey;

export const ACCESS_TOKEN_HEADER = "Cf-Access-Jwt-Assertion";
export const ACCESS_TOKEN_COOKIE = "CF_Authorization";

/** Reads and normalizes the Access settings, failing closed when either one is missing. */
export function readAccessSettings(teamDomain: string | undefined, audience: string | undefined): AccessSettings {
    const trimmedTeamDomain = teamDomain?.trim().replace(/\/+$/, "");
    const trimmedAudience = audience?.trim();
    if (!trimmedTeamDomain || !trimmedAudience)
        throw new AuthNotConfiguredError();

    const hasProtocol = /^https?:\/\//.test(trimmedTeamDomain);
    return {
        teamDomain: hasProtocol ? trimmedTeamDomain : `https://${trimmedTeamDomain}`,
        audience: trimmedAudience,
    };
}

/** Returns the signed in email when the token is valid for these settings, otherwise throws UnauthorizedError. */
export async function verifyAccessToken(
    token: string,
    settings: AccessSettings,
    resolveSigningKey: SigningKeyResolver
): Promise<{ email: string }> {
    let email: unknown;
    try {
        const { payload } = await jwtVerify(token, resolveSigningKey, {
            issuer: settings.teamDomain,
            audience: settings.audience,
            algorithms: ["RS256"],
        });
        email = payload.email;
    } catch {
        throw new UnauthorizedError();
    }

    if (typeof email !== "string" || email === "")
        throw new UnauthorizedError();
    return { email };
}

// jose caches the fetched keys inside each resolver, so keep one resolver per team for the isolate's lifetime.
const signingKeyResolversByTeam = new Map<string, SigningKeyResolver>();

export function accessSigningKeys(teamDomain: string): SigningKeyResolver {
    let resolver = signingKeyResolversByTeam.get(teamDomain);
    if (!resolver) {
        resolver = createRemoteJWKSet(new URL(`${teamDomain}/cdn-cgi/access/certs`));
        signingKeyResolversByTeam.set(teamDomain, resolver);
    }
    return resolver;
}
