import { env } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import { buildSeedStatements, type LegacyProject, type LegacyTimelineEntry } from "../../scripts/seed/buildSeedSql";
import { ProjectRepository } from "../src/repositories/projectRepository";
import { TimelineRepository } from "../src/repositories/timelineRepository";

const legacyTimeline: LegacyTimelineEntry[] = [
    { date: "2024", location: "Remote", comapny: "Independent", title: "Engineer", duties: ["Shipped it's thing"], skillSet: ["TS"] },
    { date: "2022", location: "New York", comapny: "Axoni", title: "SET", duties: [], skillSet: [] },
];

const legacyProjects: LegacyProject[] = [
    { slug: "older", file: { order: 1, heroSection: { title: "Older", subTitle: "S", description: "D" } } },
    {
        slug: "newer",
        file: {
            order: 2,
            heroSection: { title: "Newer", subTitle: "S", description: "It's \"quoted\"", githubWebsite: "https://github.com/a/b" },
            images: { cover: "/images/newer/cover.png" },
        },
    },
];

async function runSeed(): Promise<void> {
    const statements = buildSeedStatements(legacyTimeline, legacyProjects, "2026-01-01T00:00:00.000Z");
    await env.DB.batch(statements.map(statement => env.DB.prepare(statement)));
}

async function rowCount(table: string): Promise<number> {
    return (await env.DB.prepare(`SELECT COUNT(*) AS count FROM ${table}`).first<{ count: number }>())!.count;
}

describe("seed SQL against D1", () => {
    it("loads the content with exact text and old display order", async () => {
        await runSeed();

        const timeline = await new TimelineRepository(env.DB).listEntries();
        const projects = await new ProjectRepository(env.DB).listSummaries();
        expect(timeline.map(entry => entry.company)).toEqual(["Independent", "Axoni"]);
        expect(timeline[0].duties).toEqual(["Shipped it's thing"]);
        expect(projects.map(project => project.slug)).toEqual(["newer", "older"]);
        expect(projects[0].description).toBe(`It's "quoted"`);
        expect(projects[0].coverImage).toBe("/media/projects/newer/cover.png");
    });

    it("leaves exactly the seeded rows when run twice", async () => {
        await runSeed();
        await runSeed();

        expect(await rowCount("timeline_entries")).toBe(legacyTimeline.length);
        expect(await rowCount("projects")).toBe(legacyProjects.length);
    });
});
