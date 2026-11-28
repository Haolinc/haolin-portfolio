import { env } from "cloudflare:test";
import { describe, expect, it } from "vitest";

describe("content table migrations", () => {
    it("creates a timeline_entries table that stores and returns a row", async () => {
        await env.DB.prepare(
            `INSERT INTO timeline_entries (company, title, location, date_range, created_at, updated_at)
             VALUES ('Acme', 'Engineer', 'Remote', '2024 to now', '2026-01-01', '2026-01-01')`
        ).run();

        const row = await env.DB.prepare("SELECT company, duties, sort_order FROM timeline_entries").first();

        expect(row).toEqual({ company: "Acme", duties: "[]", sort_order: 0 });
    });

    it("creates a projects table that rejects a duplicate slug", async () => {
        const insertProject = env.DB.prepare(
            `INSERT INTO projects (slug, title, subtitle, description, created_at, updated_at)
             VALUES ('demo', 'Demo', 'Sub', 'Desc', '2026-01-01', '2026-01-01')`
        );
        await insertProject.run();

        await expect(insertProject.run()).rejects.toThrow(/UNIQUE/);
    });
});
