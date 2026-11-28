import type { MiddlewareHandler } from "hono";
import { getCookie } from "hono/cookie";
import type { AppEnv } from "../appTypes";
import { UnauthorizedError } from "../http/apiErrors";
import {
    ACCESS_TOKEN_COOKIE,
    ACCESS_TOKEN_HEADER,
    accessSigningKeys,
    readAccessSettings,
    type SigningKeyResolver,
    verifyAccessToken,
} from "./accessToken";

export const LOCAL_DEVELOPER_EMAIL = "developer@localhost";

/**
 * Lets a request through only with a valid Cloudflare Access token, and stores the admin's email
 * for handlers. Auth is skipped only when ADMIN_AUTH_DISABLED is exactly "true" (local development).
 */
export function requireAdmin(
    signingKeysForTeam: (teamDomain: string) => SigningKeyResolver = accessSigningKeys
): MiddlewareHandler<AppEnv> {
    return async (context, next) => {
        if (context.env.ADMIN_AUTH_DISABLED === "true") {
            context.set("adminEmail", LOCAL_DEVELOPER_EMAIL);
            return next();
        }

        const settings = readAccessSettings(context.env.ACCESS_TEAM_DOMAIN, context.env.ACCESS_AUD);
        const token = context.req.header(ACCESS_TOKEN_HEADER) ?? getCookie(context, ACCESS_TOKEN_COOKIE);
        if (!token)
            throw new UnauthorizedError();

        const { email } = await verifyAccessToken(token, settings, signingKeysForTeam(settings.teamDomain));
        context.set("adminEmail", email);
        return next();
    };
}
