import { describe, expect, it } from "vitest";
import { projectInputSchema, timelineEntryInputSchema, toValidationIssues } from "./contentSchemas";

function validTimelineEntry() {
    return {
        company: "Acme",
        title: "Engineer",
        location: "Remote",
        dateRange: "Apr 2024 to now",
        duties: ["Built things"],
        skills: ["TypeScript"],
        sortOrder: 0,
    };
}

function validProject() {
    return {
        slug: "job-tracker",
        title: "Job Tracker",
        subtitle: "Desktop app",
        description: "Tracks jobs",
    };
}

function withoutField<T extends object>(object: T, field: keyof T): Partial<T> {
    const copy: Partial<T> = { ...object };
    delete copy[field];
    return copy;
}

function failedFields(result: { success: boolean; error?: Parameters<typeof toValidationIssues>[0] }): string[] {
    if (result.success || !result.error)
        return [];
    return toValidationIssues(result.error).map(issue => issue.field);
}

describe("timelineEntryInputSchema", () => {
    it("accepts a complete entry", () => {
        expect(timelineEntryInputSchema.safeParse(validTimelineEntry()).success).toBe(true);
    });

    it("fills in empty lists and sort order when they are left out", () => {
        const requiredOnly = { company: "Acme", title: "Engineer", location: "Remote", dateRange: "2024" };

        const parsed = timelineEntryInputSchema.parse(requiredOnly);

        expect(parsed).toMatchObject({ duties: [], skills: [], sortOrder: 0 });
    });

    it("rejects blank required text after trimming", () => {
        const result = timelineEntryInputSchema.safeParse({ ...validTimelineEntry(), company: "   " });

        expect(failedFields(result)).toEqual(["company"]);
    });

    it("rejects a blank duty and points at its index", () => {
        const result = timelineEntryInputSchema.safeParse({ ...validTimelineEntry(), duties: ["ok", ""] });

        expect(failedFields(result)).toEqual(["duties.1"]);
    });

    it("rejects a fractional sort order", () => {
        const result = timelineEntryInputSchema.safeParse({ ...validTimelineEntry(), sortOrder: 1.5 });

        expect(failedFields(result)).toEqual(["sortOrder"]);
    });
});

describe("projectInputSchema", () => {
    it("accepts the required fields and fills in defaults", () => {
        const parsed = projectInputSchema.parse(validProject());

        expect(parsed).toMatchObject({
            overview: "",
            coverImage: "",
            techStack: [],
            keyFeatures: [],
            walkthrough: [],
            inDevelopment: false,
            sortOrder: 0,
        });
        expect(parsed.liveUrl).toBeUndefined();
    });

    it("reports a missing title", () => {
        const result = projectInputSchema.safeParse(withoutField(validProject(), "title"));

        expect(failedFields(result)).toEqual(["title"]);
    });

    it.each(["Job Tracker", "job--tracker", "-job", "job-", "JOB", ""])("rejects the slug %j", slug => {
        expect(failedFields(projectInputSchema.safeParse({ ...validProject(), slug }))).toEqual(["slug"]);
    });

    it.each(["a", "job-tracker", "e7-automation"])("accepts the slug %j", slug => {
        expect(projectInputSchema.safeParse({ ...validProject(), slug }).success).toBe(true);
    });

    it("treats an empty link as no link", () => {
        const parsed = projectInputSchema.parse({ ...validProject(), liveUrl: "", githubUrl: null });

        expect(parsed.liveUrl).toBeUndefined();
        expect(parsed.githubUrl).toBeUndefined();
    });

    it.each(["ftp://example.com", "javascript:alert(1)", "not a url"])("rejects the link %j", liveUrl => {
        expect(failedFields(projectInputSchema.safeParse({ ...validProject(), liveUrl }))).toEqual(["liveUrl"]);
    });

    it("accepts an https link", () => {
        const parsed = projectInputSchema.parse({ ...validProject(), githubUrl: "https://github.com/a/b" });

        expect(parsed.githubUrl).toBe("https://github.com/a/b");
    });

    it.each(["/media/uploads/a.png", "https://cdn.example.com/a.png", ""])("accepts the image reference %j", coverImage => {
        expect(projectInputSchema.safeParse({ ...validProject(), coverImage }).success).toBe(true);
    });

    it("rejects an image reference that is neither a path nor a web URL", () => {
        const result = projectInputSchema.safeParse({ ...validProject(), coverImage: "cover.png" });

        expect(failedFields(result)).toEqual(["coverImage"]);
    });

    it("validates nested key features and walkthrough steps", () => {
        const result = projectInputSchema.safeParse({
            ...validProject(),
            keyFeatures: [{ header: "Fast", body: "" }],
            walkthrough: [{ header: "Step", description: "Does it", imagePath: "bad" }],
        });

        expect(failedFields(result)).toEqual(["keyFeatures.0.body", "walkthrough.0.imagePath"]);
    });
});
