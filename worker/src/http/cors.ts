import { cors } from "hono/cors";
import type { Env } from "../env";

/** Parses the comma separated CORS_ALLOWED_ORIGINS setting. Empty in production, so no cross origin calls. */
export function allowedOrigins(env: Pick<Env, "CORS_ALLOWED_ORIGINS">): string[] {
    return (env.CORS_ALLOWED_ORIGINS ?? "")
        .split(",")
        .map(origin => origin.trim())
        .filter(origin => origin !== "");
}

/** Lets the local Next.js dev server call the Worker API from another port. */
export const corsForConfiguredOrigins = cors({
    origin: (origin, context) => (allowedOrigins(context.env as Env).includes(origin) ? origin : null),
    allowMethods: ["GET", "POST", "PUT", "DELETE"],
    allowHeaders: ["Content-Type"],
    maxAge: 600,
});
