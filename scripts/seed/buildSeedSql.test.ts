import fs from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
    buildSeedSql,
    buildSeedStatements,
    type LegacyProject,
    type LegacyProjectFile,
    type LegacyTimelineEntry,
    rewriteImagePath,
    toProjectInputs,
    toSqlLiteral,
    toTimelineEntryInputs,
} from "./buildSeedSql";
import { SEED_DATA_DIRECTORY } from "./seedSettings";

function legacyProjectFile(overrides: Partial<LegacyProjectFile> = {}): LegacyProjectFile {
    return {
        heroSection: { title: "Demo", subTitle: "Sub", description: "Desc" },
        images: { cover: "/images/demo/cover.png" },
        ...overrides,
    };
}

function legacyTimelineEntry(overrides: Partial<LegacyTimelineEntry> = {}): LegacyTimelineEntry {
    return { date: "2024", location: "Remote", comapny: "Acme", title: "Engineer", duties: ["Did it"], skillSet: ["TS"], ...overrides };
}

describe("rewriteImagePath", () => {
    it("points project images at the media route", () => {
        expect(rewriteImagePath("/images/job-tracker/cover.png")).toBe("/media/projects/job-tracker/cover.png");
    });

    it("keeps the shared fallback image as a static file", () => {
        expect(rewriteImagePath("/images/not_available.png")).toBe("/images/not_available.png");
    });

    it.each([[undefined, ""], ["", ""], ["https://cdn.example.com/a.png", "https://cdn.example.com/a.png"]])(
        "leaves %j as %j",
        (imagePath, expected) => {
            expect(rewriteImagePath(imagePath)).toBe(expected);
        }
    );
});

describe("toTimelineEntryInputs", () => {
    it("maps the misspelled comapny field to company", () => {
        const [entry] = toTimelineEntryInputs([legacyTimelineEntry({ comapny: "Axoni" })]);

        expect(entry.company).toBe("Axoni");
    });

    it("prefers a correctly spelled company field", () => {
        const [entry] = toTimelineEntryInputs([legacyTimelineEntry({ company: "Right", comapny: "Wrong" })]);

        expect(entry.company).toBe("Right");
    });

    it("keeps file order as sort order and renames the old fields", () => {
        const entries = toTimelineEntryInputs([legacyTimelineEntry({ title: "First" }), legacyTimelineEntry({ title: "Second" })]);

        expect(entries).toEqual([
            { company: "Acme", title: "First", location: "Remote", dateRange: "2024", duties: ["Did it"], skills: ["TS"], sortOrder: 0 },
            { company: "Acme", title: "Second", location: "Remote", dateRange: "2024", duties: ["Did it"], skills: ["TS"], sortOrder: 1 },
        ]);
    });

    it("throws when an entry breaks the validation rules", () => {
        expect(() => toTimelineEntryInputs([legacyTimelineEntry({ comapny: undefined })])).toThrow();
    });
});

describe("toProjectInputs", () => {
    it("orders projects by the old order value from highest to lowest", () => {
        const legacyProjects: LegacyProject[] = [
            { slug: "low", file: legacyProjectFile({ order: 1 }) },
            { slug: "high", file: legacyProjectFile({ order: 5 }) },
            { slug: "middle", file: legacyProjectFile({ order: 4 }) },
        ];

        const projects = toProjectInputs(legacyProjects);

        expect(projects.map(project => [project.slug, project.sortOrder])).toEqual([["high", 0], ["middle", 1], ["low", 2]]);
    });

    it("breaks order ties by slug so the result is stable", () => {
        const projects = toProjectInputs([
            { slug: "b", file: legacyProjectFile() },
            { slug: "a", file: legacyProjectFile() },
        ]);

        expect(projects.map(project => project.slug)).toEqual(["a", "b"]);
    });

    it("maps every old field and rewrites image paths", () => {
        const [project] = toProjectInputs([{
            slug: "demo",
            file: legacyProjectFile({
                heroSection: { title: "Demo", subTitle: "Sub", description: "Desc", githubWebsite: "https://github.com/a/demo" },
                techStack: ["React"],
                mainContent: {
                    overview: "Overview",
                    keyFeature: [{ header: "Fast", body: "Very" }],
                    walkthrough: [{ header: "Step", subheader: "Sub", description: "Does", imagePath: "/images/demo/step.png", keyTerms: ["K"] }],
                },
                inDevelopment: true,
            }),
        }]);

        expect(project).toEqual({
            slug: "demo",
            title: "Demo",
            subtitle: "Sub",
            description: "Desc",
            overview: "Overview",
            liveUrl: undefined,
            githubUrl: "https://github.com/a/demo",
            coverImage: "/media/projects/demo/cover.png",
            techStack: ["React"],
            keyFeatures: [{ header: "Fast", body: "Very" }],
            walkthrough: [{ header: "Step", subheader: "Sub", description: "Does", imagePath: "/media/projects/demo/step.png", keyTerms: ["K"] }],
            inDevelopment: true,
            sortOrder: 0,
        });
    });
});

describe("toSqlLiteral", () => {
    it.each([
        ["plain", "'plain'"],
        ["It's here", "'It''s here'"],
        ["''", "''''''"],
        [null, "NULL"],
        [undefined, "NULL"],
        [true, "1"],
        [false, "0"],
        [42, "42"],
    ])("writes %j as %s", (value, expected) => {
        expect(toSqlLiteral(value)).toBe(expected);
    });

    it("refuses numbers SQL cannot hold", () => {
        expect(() => toSqlLiteral(Number.NaN)).toThrow();
    });
});

describe("buildSeedStatements", () => {
    it("clears both tables before inserting", () => {
        const statements = buildSeedStatements([legacyTimelineEntry()], [{ slug: "demo", file: legacyProjectFile() }], "2026-01-01T00:00:00.000Z");

        expect(statements.slice(0, 2)).toEqual(["DELETE FROM timeline_entries", "DELETE FROM projects"]);
        expect(statements).toHaveLength(4);
        expect(statements[3]).toContain("'/media/projects/demo/cover.png'");
    });

    it("escapes quotes inside text", () => {
        const statements = buildSeedStatements([legacyTimelineEntry({ title: "Ops' lead" })], [], "2026-01-01T00:00:00.000Z");

        expect(statements[2]).toContain("'Ops'' lead'");
    });
});

describe("buildSeedSql", () => {
    it("ends every statement with a semicolon and starts with a do not edit note", () => {
        const sql = buildSeedSql([legacyTimelineEntry()], [], "2026-01-01T00:00:00.000Z");

        expect(sql.startsWith("-- Generated")).toBe(true);
        expect(sql.trim().endsWith(";")).toBe(true);
        expect(sql.split(";\n")).toHaveLength(4);
    });
});

describe("the real seed data", () => {
    it("passes validation and keeps all five projects and the timeline", async () => {
        const timeline = JSON.parse(await fs.readFile(path.join(SEED_DATA_DIRECTORY, "timeline.json"), "utf8"));
        const projectsDirectory = path.join(SEED_DATA_DIRECTORY, "projects");
        const projectFiles = await fs.readdir(projectsDirectory);
        const legacyProjects = await Promise.all(projectFiles.map(async fileName => ({
            slug: path.basename(fileName, ".json"),
            file: JSON.parse(await fs.readFile(path.join(projectsDirectory, fileName), "utf8")),
        })));

        const projects = toProjectInputs(legacyProjects);

        expect(toTimelineEntryInputs(timeline).length).toBe(timeline.length);
        expect(projects).toHaveLength(projectFiles.length);
        for (const project of projects) {
            expect(project.coverImage).toMatch(/^\/media\/projects\//);
            project.walkthrough.forEach(step => expect(step.imagePath).not.toMatch(/^\/images\/(?!not_available)/));
        }
    });
});
