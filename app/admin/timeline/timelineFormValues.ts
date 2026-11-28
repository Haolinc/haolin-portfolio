import type { TimelineEntryDraft } from "@/shared/contentSchemas";
import type { TimelineEntry } from "@/shared/contentTypes";
import { linesToList, listToLines, textToSortOrder } from "../formHelpers";

/** What the timeline form edits. Lists are one item per line. */
export interface TimelineFormValues {
    company: string;
    title: string;
    location: string;
    dateRange: string;
    dutiesText: string;
    skillsText: string;
    sortOrderText: string;
}

export function emptyTimelineFormValues(nextSortOrder: number): TimelineFormValues {
    return { company: "", title: "", location: "", dateRange: "", dutiesText: "", skillsText: "", sortOrderText: String(nextSortOrder) };
}

export function timelineEntryToFormValues(entry: TimelineEntry): TimelineFormValues {
    return {
        company: entry.company,
        title: entry.title,
        location: entry.location,
        dateRange: entry.dateRange,
        dutiesText: listToLines(entry.duties),
        skillsText: listToLines(entry.skills),
        sortOrderText: String(entry.sortOrder),
    };
}

export function formValuesToTimelineDraft(values: TimelineFormValues): TimelineEntryDraft {
    return {
        company: values.company,
        title: values.title,
        location: values.location,
        dateRange: values.dateRange,
        duties: linesToList(values.dutiesText),
        skills: linesToList(values.skillsText),
        sortOrder: textToSortOrder(values.sortOrderText),
    };
}
