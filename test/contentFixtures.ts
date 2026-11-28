import type { Project, ProjectSummary, TimelineEntry } from "@/shared/contentTypes";

export function sampleTimelineEntry(overrides: Partial<TimelineEntry> = {}): TimelineEntry {
    return {
        id: 1,
        company: "Acme",
        title: "Software Engineer",
        location: "Remote",
        dateRange: "Apr 2024 to now",
        duties: ["Built the API"],
        skills: ["TypeScript"],
        sortOrder: 0,
        ...overrides,
    };
}

export function sampleProject(overrides: Partial<Project> = {}): Project {
    return {
        id: 1,
        slug: "job-tracker",
        title: "Job Tracker",
        subtitle: "Desktop app",
        description: "Tracks job applications",
        overview: "A longer overview",
        githubUrl: "https://github.com/example/job-tracker",
        coverImage: "/media/projects/job-tracker/cover.png",
        techStack: ["React", "SQLite"],
        keyFeatures: [{ header: "Sync", body: "Syncs with Gmail" }],
        walkthrough: [{ header: "Board", subheader: "Fills itself", description: "Cards appear", imagePath: "/media/board.png", keyTerms: ["Kanban"] }],
        inDevelopment: false,
        sortOrder: 0,
        updatedAt: "2026-07-17T10:00:00.000Z",
        ...overrides,
    };
}

export function sampleProjectSummary(overrides: Partial<ProjectSummary> = {}): ProjectSummary {
    const { id, slug, title, subtitle, description, techStack, coverImage, inDevelopment, sortOrder } = sampleProject();
    return { id, slug, title, subtitle, description, techStack, coverImage, inDevelopment, sortOrder, ...overrides };
}
