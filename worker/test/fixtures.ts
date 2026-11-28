import type { ProjectInput, TimelineEntryInput } from "../../shared/contentSchemas";
import type { Clock } from "../src/repositories/clock";

export function sampleTimelineEntry(overrides: Partial<TimelineEntryInput> = {}): TimelineEntryInput {
    return {
        company: "Acme",
        title: "Software Engineer",
        location: "Remote",
        dateRange: "Apr 2024 to now",
        duties: ["Built the API", "Wrote the tests"],
        skills: ["TypeScript", "Cloudflare"],
        sortOrder: 0,
        ...overrides,
    };
}

export function sampleProject(overrides: Partial<ProjectInput> = {}): ProjectInput {
    return {
        slug: "job-tracker",
        title: "Job Tracker",
        subtitle: "Desktop app",
        description: "Tracks job applications",
        overview: "A longer overview",
        liveUrl: undefined,
        githubUrl: "https://github.com/example/job-tracker",
        coverImage: "/media/projects/job-tracker/cover.png",
        techStack: ["React", "SQLite"],
        keyFeatures: [{ header: "Sync", body: "Syncs with Gmail" }],
        walkthrough: [{
            header: "Board",
            subheader: "Fills itself",
            description: "Cards appear",
            imagePath: "/media/projects/job-tracker/board.png",
            keyTerms: ["Kanban"],
        }],
        inDevelopment: false,
        sortOrder: 0,
        ...overrides,
    };
}

/** A clock that returns the given times in order, repeating the last one. */
export function clockReturning(...isoTimes: string[]): Clock {
    let callCount = 0;
    return () => isoTimes[Math.min(callCount++, isoTimes.length - 1)];
}
