// Bindings and settings the Worker receives from wrangler.jsonc and .dev.vars.
// Runtime types such as D1Database come from worker-configuration.d.ts (`npm run cf-typegen`).
export interface Env {
    /** The static Next.js export. */
    ASSETS: Fetcher;
    /** Timeline entries and projects. */
    DB: D1Database;
    /** Uploaded and seeded images. */
    MEDIA_BUCKET: R2Bucket;

    /** Cloudflare Access team URL, for example https://your-team.cloudflareaccess.com */
    ACCESS_TEAM_DOMAIN?: string;
    /** Audience tag of the Access application that protects the admin. */
    ACCESS_AUD?: string;
    /** Optional absolute base URL for images, used instead of /media when set. */
    MEDIA_BASE_URL?: string;

    /** Local development only. Exactly "true" turns admin auth off. */
    ADMIN_AUTH_DISABLED?: string;
    /** Local development only. Comma separated origins allowed to call the API. */
    CORS_ALLOWED_ORIGINS?: string;
}
