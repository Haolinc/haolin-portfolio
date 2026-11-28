import { env } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import { clockReturning, sampleProject } from "../../test/fixtures";
import { NotFoundError, SlugTakenError } from "../http/apiErrors";
import { ProjectRepository } from "./projectRepository";

function createRepository(clock = clockReturning("2026-01-01T00:00:00.000Z")) {
    return new ProjectRepository(env.DB, clock);
}

describe("ProjectRepository", () => {
    describe("createProject and findBySlug", () => {
        it("stores every field and returns the full project", async () => {
            const input = sampleProject();

            const created = await createRepository().createProject(input);

            const expected = { ...input, id: created.id, updatedAt: "2026-01-01T00:00:00.000Z" };
            expect(created).toEqual(expected);
            expect(await createRepository().findBySlug("job-tracker")).toEqual(expected);
        });

        it("leaves missing links out of the result", async () => {
            const created = await createRepository().createProject(sampleProject({ liveUrl: undefined, githubUrl: undefined }));

            expect(created.liveUrl).toBeUndefined();
            expect(created.githubUrl).toBeUndefined();
        });

        it("returns null for an unknown slug", async () => {
            await expect(createRepository().findBySlug("missing")).resolves.toBeNull();
        });

        it("throws SlugTakenError when the slug is already used", async () => {
            const repository = createRepository();
            await repository.createProject(sampleProject({ slug: "lilybloom" }));

            await expect(repository.createProject(sampleProject({ slug: "lilybloom" }))).rejects.toThrow(SlugTakenError);
        });
    });

    describe("listSummaries", () => {
        it("lists by sort order, then by id, without the long fields", async () => {
            const repository = createRepository();
            await repository.createProject(sampleProject({ slug: "second", sortOrder: 1 }));
            await repository.createProject(sampleProject({ slug: "first", sortOrder: 0, inDevelopment: true }));

            const summaries = await repository.listSummaries();

            expect(summaries.map(summary => summary.slug)).toEqual(["first", "second"]);
            expect(summaries[0]).toEqual({
                id: expect.any(Number),
                slug: "first",
                title: "Job Tracker",
                subtitle: "Desktop app",
                description: "Tracks job applications",
                techStack: ["React", "SQLite"],
                coverImage: "/media/projects/job-tracker/cover.png",
                inDevelopment: true,
                sortOrder: 0,
            });
        });
    });

    describe("hasSlug", () => {
        it("tells whether a project uses the slug", async () => {
            const repository = createRepository();
            await repository.createProject(sampleProject({ slug: "lilybloom" }));

            expect(await repository.hasSlug("lilybloom")).toBe(true);
            expect(await repository.hasSlug("other")).toBe(false);
        });
    });

    describe("updateProject", () => {
        it("replaces the fields and moves updatedAt to the save time", async () => {
            const repository = createRepository(clockReturning("2026-01-01T00:00:00.000Z", "2026-02-01T00:00:00.000Z"));
            const created = await repository.createProject(sampleProject());

            const updated = await repository.updateProject(created.id, sampleProject({ title: "Renamed", techStack: [] }));

            expect(updated).toMatchObject({ id: created.id, title: "Renamed", techStack: [], updatedAt: "2026-02-01T00:00:00.000Z" });
        });

        it("renames the slug so only the new slug finds the project", async () => {
            const repository = createRepository();
            const created = await repository.createProject(sampleProject({ slug: "old" }));

            await repository.updateProject(created.id, sampleProject({ slug: "new" }));

            expect(await repository.findBySlug("new")).not.toBeNull();
            expect(await repository.findBySlug("old")).toBeNull();
        });

        it("throws SlugTakenError when renaming to another project's slug", async () => {
            const repository = createRepository();
            await repository.createProject(sampleProject({ slug: "taken" }));
            const other = await repository.createProject(sampleProject({ slug: "other" }));

            await expect(repository.updateProject(other.id, sampleProject({ slug: "taken" }))).rejects.toThrow(SlugTakenError);
        });

        it("allows saving a project with its own unchanged slug", async () => {
            const repository = createRepository();
            const created = await repository.createProject(sampleProject({ slug: "same" }));

            await expect(repository.updateProject(created.id, sampleProject({ slug: "same" }))).resolves.toMatchObject({ slug: "same" });
        });

        it("throws NotFoundError for a missing id", async () => {
            await expect(createRepository().updateProject(999, sampleProject())).rejects.toThrow(NotFoundError);
        });
    });

    describe("deleteProject", () => {
        it("removes the project", async () => {
            const repository = createRepository();
            const created = await repository.createProject(sampleProject());

            await repository.deleteProject(created.id);

            expect(await repository.listSummaries()).toEqual([]);
        });

        it("throws NotFoundError for a missing id", async () => {
            await expect(createRepository().deleteProject(999)).rejects.toThrow(NotFoundError);
        });
    });
});
