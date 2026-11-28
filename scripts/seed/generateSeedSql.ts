// Reads seed/data and writes seed/seed.sql. Run with `npm run seed:sql`.
import fs from "node:fs/promises";
import path from "node:path";
import { buildSeedSql, type LegacyProject, type LegacyTimelineEntry } from "./buildSeedSql";
import { SEED_DATA_DIRECTORY, SEED_SQL_FILE } from "./seedSettings";

async function readJson<Content>(filePath: string): Promise<Content> {
    return JSON.parse(await fs.readFile(filePath, "utf8")) as Content;
}

async function readLegacyProjects(): Promise<LegacyProject[]> {
    const projectsDirectory = path.join(SEED_DATA_DIRECTORY, "projects");
    const fileNames = (await fs.readdir(projectsDirectory)).filter(fileName => fileName.endsWith(".json"));
    return Promise.all(fileNames.map(async fileName => ({
        slug: path.basename(fileName, ".json"),
        file: await readJson(path.join(projectsDirectory, fileName)),
    })));
}

async function main(): Promise<void> {
    const legacyTimeline = await readJson<LegacyTimelineEntry[]>(path.join(SEED_DATA_DIRECTORY, "timeline.json"));
    const legacyProjects = await readLegacyProjects();

    const sql = buildSeedSql(legacyTimeline, legacyProjects, new Date().toISOString());
    await fs.writeFile(SEED_SQL_FILE, sql, "utf8");

    console.log(`Wrote ${legacyTimeline.length} timeline entries and ${legacyProjects.length} projects to ${SEED_SQL_FILE}`);
}

await main();
