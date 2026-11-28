import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { DATABASE_NAME, MEDIA_BUCKET_NAME } from "./seed/seedSettings";

interface WranglerConfig {
    vars?: Record<string, string>;
    d1_databases?: { binding: string; database_name: string }[];
    r2_buckets?: { binding: string; bucket_name: string }[];
    assets?: { not_found_handling?: string; run_worker_first?: string[] };
}

function readWranglerConfig(): WranglerConfig {
    const text = fs.readFileSync(path.resolve(import.meta.dirname, "..", "wrangler.jsonc"), "utf8");
    const withoutLineComments = text.replace(/^\s*\/\/.*$/gm, "");
    return JSON.parse(withoutLineComments) as WranglerConfig;
}

describe("wrangler.jsonc", () => {
    const config = readWranglerConfig();

    it("never ships the local only settings", () => {
        expect(config.vars).not.toHaveProperty("ADMIN_AUTH_DISABLED");
        expect(config.vars).not.toHaveProperty("CORS_ALLOWED_ORIGINS");
    });

    it("uses the same database and bucket names as the seed scripts", () => {
        expect(config.d1_databases?.find(database => database.binding === "DB")?.database_name).toBe(DATABASE_NAME);
        expect(config.r2_buckets?.find(bucket => bucket.binding === "MEDIA_BUCKET")?.bucket_name).toBe(MEDIA_BUCKET_NAME);
    });

    it("lets unmatched paths reach the Worker so old project links can redirect", () => {
        expect(config.assets?.not_found_handling).toBeUndefined();
        expect(config.assets?.run_worker_first).toEqual(["/api/*", "/media/*"]);
    });
});
