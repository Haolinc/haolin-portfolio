import { describe, expect, it } from "vitest";
import { projectInputSchema, timelineEntryInputSchema } from "@/shared/contentSchemas";
import { sampleProject, sampleTimelineEntry } from "@/test/contentFixtures";
import {
    emptyProjectFormValues,
    formValuesToProjectDraft,
    projectToFormValues,
    suggestSlug,
} from "./projects/projectFormValues";
import { emptyTimelineFormValues, formValuesToTimelineDraft, timelineEntryToFormValues } from "./timeline/timelineFormValues";

describe("timeline form values", () => {
    it("round trips an entry through the form unchanged", () => {
        const entry = sampleTimelineEntry({ duties: ["One", "Two"], sortOrder: 4 });

        const draft = formValuesToTimelineDraft(timelineEntryToFormValues(entry));

        expect({ ...timelineEntryInputSchema.parse(draft), id: entry.id }).toEqual(entry);
    });

    it("starts a new entry with the suggested sort order", () => {
        expect(emptyTimelineFormValues(3).sortOrderText).toBe("3");
    });
});

describe("project form values", () => {
    it("round trips a project through the form unchanged", () => {
        const project = sampleProject({ liveUrl: "https://example.com" });

        const draft = formValuesToProjectDraft(projectToFormValues(project));

        expect({ ...projectInputSchema.parse(draft), id: project.id, updatedAt: project.updatedAt }).toEqual(project);
    });

    it("turns empty links into no link", () => {
        const draft = formValuesToProjectDraft({ ...emptyProjectFormValues(0), slug: "a", title: "A", subtitle: "S", description: "D" });

        const parsed = projectInputSchema.parse(draft);

        expect(parsed.liveUrl).toBeUndefined();
        expect(parsed.githubUrl).toBeUndefined();
    });

    it("splits walkthrough key terms by line", () => {
        const values = projectToFormValues(sampleProject());
        values.walkthrough[0].keyTermsText = "Kanban\nDrag and drop\n";

        const draft = formValuesToProjectDraft(values);

        expect(draft.walkthrough?.[0].keyTerms).toEqual(["Kanban", "Drag and drop"]);
    });
});

describe("suggestSlug", () => {
    it.each([
        ["Job Tracker", "job-tracker"],
        ["  Epic Seven: Automation!  ", "epic-seven-automation"],
        ["Café 2", "cafe-2"],
        ["", ""],
    ])("turns %j into %j", (title, slug) => {
        expect(suggestSlug(title)).toBe(slug);
    });
});
