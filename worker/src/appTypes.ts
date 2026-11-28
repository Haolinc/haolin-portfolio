import type { Env } from "./env";

/** Hono generics for this app: Worker bindings plus values set by middleware. */
export interface AppEnv {
    Bindings: Env;
    Variables: {
        /** Email of the signed in admin, set by the admin auth middleware. */
        adminEmail: string;
    };
}
