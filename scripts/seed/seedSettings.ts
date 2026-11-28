import path from "node:path";

// Keep these in step with wrangler.jsonc.
export const DATABASE_NAME = "portfolio";
export const MEDIA_BUCKET_NAME = "portfolio-media";

const projectRoot = path.resolve(import.meta.dirname, "..", "..");

export const SEED_DATA_DIRECTORY = path.join(projectRoot, "seed", "data");
export const SEED_IMAGES_DIRECTORY = path.join(projectRoot, "seed", "images");
export const SEED_SQL_FILE = path.join(projectRoot, "seed", "seed.sql");
export const WRANGLER_CLI = path.join(projectRoot, "node_modules", "wrangler", "bin", "wrangler.js");

export type SeedTarget = "--local" | "--remote";

export function readSeedTarget(commandLineArguments: string[]): SeedTarget {
    if (commandLineArguments.includes("--remote"))
        return "--remote";
    if (commandLineArguments.includes("--local"))
        return "--local";
    throw new Error("Pass --local or --remote");
}
