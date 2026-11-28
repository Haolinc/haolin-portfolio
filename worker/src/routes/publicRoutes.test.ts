import { env } from "cloudflare:test";
import { describe, expect, it, vi } from "vitest";
import type { ApiErrorBody, Project, ProjectSummary, TimelineEntry } from "../../../shared/contentTypes";
import { sampleProject, sampleTimelineEntry } from "../../test/fixtures";
import { createTestApp } from "../../test/testApp";
import { ProjectRepository } from "../repositories/projectRepository";
import { TimelineRepository } from "../repositories/timelineRepository";
import { PUBLIC_CONTENT_CACHE_CONTROL } from "./publicRoutes";

describe("public routes", () => {
    describe("GET /api/timeline", () => {
        it("returns entries in display order with a short cache header", async () => {
            const repository = new TimelineRepository(env.DB);
            await repository.createEntry(sampleTimelineEntry({ company: "C", sortOrder: 2 }));
            await repository.createEntry(sampleTimelineEntry({ company: "A", sortOrder: 0 }));
            await repository.createEntry(sampleTimelineEntry({ company: "B", sortOrder: 1 }));
            const app = await createTestApp();

            const response = await app.request("/api/timeline");

            expect(response.status).toBe(200);
            expect(response.headers.get("Cache-Control")).toBe(PUBLIC_CONTENT_CACHE_CONTROL);
            const entries = await response.json() as TimelineEntry[];
            expect(entries.map(entry => entry.company)).toEqual(["A", "B", "C"]);
        });

        it("returns an empty array when there are no entries", async () => {
            const response = await (await createTestApp()).request("/api/timeline");

            expect(await response.json()).toEqual([]);
        });
    });

    describe("GET /api/projects", () => {
        it("returns summaries without overview, key features, or walkthrough", async () => {
            await new ProjectRepository(env.DB).createProject(sampleProject());

            const response = await (await createTestApp()).request("/api/projects");

            const [summary] = await response.json() as ProjectSummary[];
            expect(summary.slug).toBe("job-tracker");
            expect(summary).not.toHaveProperty("overview");
            expect(summary).not.toHaveProperty("keyFeatures");
            expect(summary).not.toHaveProperty("walkthrough");
        });
    });

    describe("GET /api/projects/:slug", () => {
        it("returns the full project with updatedAt", async () => {
            await new ProjectRepository(env.DB).createProject(sampleProject());

            const response = await (await createTestApp()).request("/api/projects/job-tracker");

            expect(response.status).toBe(200);
            const project = await response.json() as Project;
            expect(project).toMatchObject({ slug: "job-tracker", overview: "A longer overview", updatedAt: expect.any(String) });
            expect(project.keyFeatures).toHaveLength(1);
        });

        it("answers 404 with a JSON error for an unknown slug, without a cache header", async () => {
            const response = await (await createTestApp()).request("/api/projects/missing");

            expect(response.status).toBe(404);
            expect(response.headers.get("Cache-Control")).toBeNull();
            expect((await response.json() as ApiErrorBody).error.code).toBe("not_found");
        });
    });

    it("answers unknown API routes with a JSON 404", async () => {
        const response = await (await createTestApp()).request("/api/does-not-exist");

        expect(response.status).toBe(404);
        expect((await response.json() as ApiErrorBody).error.code).toBe("not_found");
    });

    it("answers 500 with a generic message when the database fails", async () => {
        vi.spyOn(console, "error").mockImplementation(() => {});
        const brokenDatabase = { prepare: () => { throw new Error("D1 exploded"); } } as unknown as D1Database;
        const app = await createTestApp({ DB: brokenDatabase });

        const response = await app.request("/api/timeline");

        expect(response.status).toBe(500);
        expect(await response.json()).toEqual({ error: { code: "internal_error", message: "Something went wrong" } });
    });
});
