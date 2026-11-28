// Uploads every image under seed/images to R2 at the same relative key.
// Run with `npm run seed:local` or `npm run seed:remote`.
import { spawnSync } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import { contentTypeForFile, seedImageKey } from "./seedImages";
import { MEDIA_BUCKET_NAME, readSeedTarget, SEED_IMAGES_DIRECTORY, type SeedTarget, WRANGLER_CLI } from "./seedSettings";

function uploadImage(filePath: string, key: string, contentType: string, target: SeedTarget): void {
    const result = spawnSync(
        process.execPath,
        [WRANGLER_CLI, "r2", "object", "put", `${MEDIA_BUCKET_NAME}/${key}`, "--file", filePath, "--content-type", contentType, target],
        { stdio: ["ignore", "ignore", "inherit"] }
    );
    if (result.status !== 0)
        throw new Error(`Uploading ${key} failed`);
}

async function main(): Promise<void> {
    const target = readSeedTarget(process.argv.slice(2));
    const relativePaths = await fs.readdir(SEED_IMAGES_DIRECTORY, { recursive: true });

    let uploadedCount = 0;
    for (const relativePath of relativePaths) {
        const contentType = contentTypeForFile(relativePath);
        if (!contentType)
            continue;
        const key = seedImageKey(relativePath);
        uploadImage(path.join(SEED_IMAGES_DIRECTORY, relativePath), key, contentType, target);
        uploadedCount++;
        console.log(`Uploaded ${key}`);
    }
    console.log(`Uploaded ${uploadedCount} images to ${MEDIA_BUCKET_NAME} (${target.slice(2)})`);
}

await main();
