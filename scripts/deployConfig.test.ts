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

interface VercelConfig {
    git?: { deploymentEnabled?: Record<string, boolean> };
}

/** main stays on Vercel for old resume links; this branch is the Cloudflare site. */
const CLOUDFLARE_DEPLOY_BRANCH = "cloudflare-migration";

function readProjectFile(relativePath: string): string {
    return fs.readFileSync(path.resolve(import.meta.dirname, "..", relativePath), "utf8");
}

function readWranglerConfig(): WranglerConfig {
    const withoutLineComments = readProjectFile("wrangler.jsonc").replace(/^\s*\/\/.*$/gm, "");
    return JSON.parse(withoutLineComments) as WranglerConfig;
}

function readVercelConfig(): VercelConfig {
    return JSON.parse(readProjectFile("vercel.json")) as VercelConfig;
}

function readPushTriggerBranches(workflow: string): string[] {
    const branchList = workflow.match(/push:\s+branches:\s*\[([^\]]*)\]/)?.[1] ?? "";
    return [...branchList.matchAll(/"([^"]+)"/g)].map(match => match[1]);
}

/** The first `if:` after the deploy job starts is that job's condition. */
function readDeployJobCondition(workflow: string): string {
    return workflow.match(/^\s+deploy:[\s\S]*?^\s+if:\s*(.+)$/m)?.[1] ?? "";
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

describe("deploy workflow", () => {
    const workflow = readProjectFile(".github/workflows/deploy.yml");

    it("runs on pushes to the Cloudflare branch only", () => {
        expect(readPushTriggerBranches(workflow)).toEqual([CLOUDFLARE_DEPLOY_BRANCH]);
    });

    it("deploys only for pushes to the Cloudflare branch, never main or pull requests", () => {
        const condition = readDeployJobCondition(workflow);
        expect(condition).toContain(`github.ref == 'refs/heads/${CLOUDFLARE_DEPLOY_BRANCH}'`);
        expect(condition).toContain("github.event_name != 'pull_request'");
        expect(condition).not.toContain("refs/heads/main");
    });
});

describe("vercel.json", () => {
    const deploymentEnabled = readVercelConfig().git?.deploymentEnabled;

    it("keeps Vercel from building the Cloudflare branch", () => {
        expect(deploymentEnabled?.[CLOUDFLARE_DEPLOY_BRANCH]).toBe(false);
    });

    it("leaves main deploying to Vercel", () => {
        expect(deploymentEnabled).not.toHaveProperty("main");
    });
});
