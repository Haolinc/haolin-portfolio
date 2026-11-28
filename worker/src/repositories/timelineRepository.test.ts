import { env } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import { sampleTimelineEntry } from "../../test/fixtures";
import { NotFoundError } from "../http/apiErrors";
import { TimelineRepository } from "./timelineRepository";

function createRepository() {
    return new TimelineRepository(env.DB);
}

describe("TimelineRepository", () => {
    it("returns an empty list when there are no entries", async () => {
        await expect(createRepository().listEntries()).resolves.toEqual([]);
    });

    it("creates an entry and returns it with a new id", async () => {
        const input = sampleTimelineEntry();

        const created = await createRepository().createEntry(input);

        expect(created).toEqual({ id: expect.any(Number), ...input });
    });

    it("lists entries by sort order, then by id", async () => {
        const repository = createRepository();
        await repository.createEntry(sampleTimelineEntry({ company: "Second", sortOrder: 1 }));
        await repository.createEntry(sampleTimelineEntry({ company: "Third", sortOrder: 2 }));
        await repository.createEntry(sampleTimelineEntry({ company: "First", sortOrder: 0 }));
        await repository.createEntry(sampleTimelineEntry({ company: "Third tie", sortOrder: 2 }));

        const companies = (await repository.listEntries()).map(entry => entry.company);

        expect(companies).toEqual(["First", "Second", "Third", "Third tie"]);
    });

    it("keeps duties and skills exactly as given, including quotes and unicode", async () => {
        const duties = [`Said "hello"`, "It's done", "Café ✓"];

        await createRepository().createEntry(sampleTimelineEntry({ duties, skills: [] }));

        const [stored] = await createRepository().listEntries();
        expect(stored.duties).toEqual(duties);
        expect(stored.skills).toEqual([]);
    });

    it("updates an entry and returns the stored version", async () => {
        const repository = createRepository();
        const created = await repository.createEntry(sampleTimelineEntry());

        const updated = await repository.updateEntry(created.id, sampleTimelineEntry({ title: "Staff Engineer" }));

        expect(updated.title).toBe("Staff Engineer");
        expect(await repository.listEntries()).toEqual([updated]);
    });

    it("throws NotFoundError when updating a missing entry", async () => {
        await expect(createRepository().updateEntry(999, sampleTimelineEntry())).rejects.toThrow(NotFoundError);
    });

    it("deletes an entry", async () => {
        const repository = createRepository();
        const created = await repository.createEntry(sampleTimelineEntry());

        await repository.deleteEntry(created.id);

        expect(await repository.listEntries()).toEqual([]);
    });

    it("throws NotFoundError when deleting a missing entry", async () => {
        await expect(createRepository().deleteEntry(999)).rejects.toThrow(NotFoundError);
    });
});
