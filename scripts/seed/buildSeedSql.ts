// Turns the old portfolio JSON files into SQL for D1. Pure functions only, so it runs in Node and in Worker tests.
import {
    type ProjectInput,
    projectInputSchema,
    type TimelineEntryInput,
    timelineEntryInputSchema,
} from "../../shared/contentSchemas";

/** One entry of seed/data/timeline.json, in the old site's format. */
export interface LegacyTimelineEntry {
    date: string;
    location: string;
    /** The old file misspells "company". */
    comapny?: string;
    company?: string;
    title: string;
    duties?: string[];
    skillSet?: string[];
}

/** One seed/data/projects/<slug>.json file, in the old site's format. */
export interface LegacyProjectFile {
    order?: number;
    heroSection: {
        title: string;
        subTitle: string;
        description: string;
        liveWebsite?: string;
        githubWebsite?: string;
    };
    techStack?: string[];
    mainContent?: {
        overview?: string;
        keyFeature?: { header: string; body: string }[];
        walkthrough?: { header: string; subheader?: string; description: string; imagePath?: string; keyTerms?: string[] }[];
    };
    images?: { cover?: string };
    inDevelopment?: boolean;
}

export interface LegacyProject {
    slug: string;
    file: LegacyProjectFile;
}

const LEGACY_IMAGE_PATH = /^\/images\/([^/]+)\/(.+)$/;
const SHARED_FALLBACK_IMAGE = "/images/not_available.png";

/** "/images/job-tracker/cover.png" becomes "/media/projects/job-tracker/cover.png". Other paths stay as they are. */
export function rewriteImagePath(imagePath: string | undefined): string {
    if (!imagePath || imagePath === SHARED_FALLBACK_IMAGE)
        return imagePath ?? "";
    const match = LEGACY_IMAGE_PATH.exec(imagePath);
    return match ? `/media/projects/${match[1]}/${match[2]}` : imagePath;
}

/** Keeps the file order, which is how the old site displayed the timeline. */
export function toTimelineEntryInputs(legacyEntries: LegacyTimelineEntry[]): TimelineEntryInput[] {
    return legacyEntries.map((legacyEntry, index) =>
        timelineEntryInputSchema.parse({
            company: legacyEntry.company ?? legacyEntry.comapny,
            title: legacyEntry.title,
            location: legacyEntry.location,
            dateRange: legacyEntry.date,
            duties: legacyEntry.duties ?? [],
            skills: legacyEntry.skillSet ?? [],
            sortOrder: index,
        })
    );
}

/** The old site showed the highest "order" first. Ties keep alphabetical slug order. */
export function toProjectInputs(legacyProjects: LegacyProject[]): ProjectInput[] {
    const displayOrder = [...legacyProjects].sort(
        (first, second) => (second.file.order ?? 0) - (first.file.order ?? 0) || first.slug.localeCompare(second.slug)
    );
    return displayOrder.map(({ slug, file }, index) =>
        projectInputSchema.parse({
            slug,
            title: file.heroSection.title,
            subtitle: file.heroSection.subTitle,
            description: file.heroSection.description,
            overview: file.mainContent?.overview ?? "",
            liveUrl: file.heroSection.liveWebsite,
            githubUrl: file.heroSection.githubWebsite,
            coverImage: rewriteImagePath(file.images?.cover),
            techStack: file.techStack ?? [],
            keyFeatures: file.mainContent?.keyFeature ?? [],
            walkthrough: (file.mainContent?.walkthrough ?? []).map(step => ({
                ...step,
                imagePath: rewriteImagePath(step.imagePath),
            })),
            inDevelopment: file.inDevelopment ?? false,
            sortOrder: index,
        })
    );
}

type SqlValue = string | number | boolean | null | undefined;

/** Writes a value as a SQL literal. Text has single quotes doubled, which is all SQLite needs. */
export function toSqlLiteral(value: SqlValue): string {
    if (value === null || value === undefined)
        return "NULL";
    if (typeof value === "boolean")
        return value ? "1" : "0";
    if (typeof value === "number") {
        if (!Number.isFinite(value))
            throw new Error(`Cannot write ${value} as SQL`);
        return String(value);
    }
    return `'${value.replaceAll("'", "''")}'`;
}

function insertStatement(table: string, row: Record<string, SqlValue>): string {
    const columns = Object.keys(row).join(", ");
    const values = Object.values(row).map(toSqlLiteral).join(", ");
    return `INSERT INTO ${table} (${columns}) VALUES (${values})`;
}

function timelineEntryRow(entry: TimelineEntryInput, seededAt: string): Record<string, SqlValue> {
    return {
        company: entry.company,
        title: entry.title,
        location: entry.location,
        date_range: entry.dateRange,
        duties: JSON.stringify(entry.duties),
        skills: JSON.stringify(entry.skills),
        sort_order: entry.sortOrder,
        created_at: seededAt,
        updated_at: seededAt,
    };
}

function projectRow(project: ProjectInput, seededAt: string): Record<string, SqlValue> {
    return {
        slug: project.slug,
        title: project.title,
        subtitle: project.subtitle,
        description: project.description,
        overview: project.overview,
        live_url: project.liveUrl,
        github_url: project.githubUrl,
        cover_image: project.coverImage,
        tech_stack: JSON.stringify(project.techStack),
        key_features: JSON.stringify(project.keyFeatures),
        walkthrough: JSON.stringify(project.walkthrough),
        in_development: project.inDevelopment,
        sort_order: project.sortOrder,
        created_at: seededAt,
        updated_at: seededAt,
    };
}

/** Statements that replace all content with the seed data. Safe to run again. */
export function buildSeedStatements(
    legacyTimeline: LegacyTimelineEntry[],
    legacyProjects: LegacyProject[],
    seededAt: string
): string[] {
    return [
        "DELETE FROM timeline_entries",
        "DELETE FROM projects",
        ...toTimelineEntryInputs(legacyTimeline).map(entry => insertStatement("timeline_entries", timelineEntryRow(entry, seededAt))),
        ...toProjectInputs(legacyProjects).map(project => insertStatement("projects", projectRow(project, seededAt))),
    ];
}

export function buildSeedSql(legacyTimeline: LegacyTimelineEntry[], legacyProjects: LegacyProject[], seededAt: string): string {
    const statements = buildSeedStatements(legacyTimeline, legacyProjects, seededAt);
    return `-- Generated by scripts/seed/generateSeedSql.ts. Do not edit by hand.\n${statements.join(";\n")};\n`;
}
