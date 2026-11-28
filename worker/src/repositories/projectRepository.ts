import type { KeyFeature, ProjectInput, WalkthroughStep } from "../../../shared/contentSchemas";
import type { Project, ProjectSummary } from "../../../shared/contentTypes";
import { NotFoundError, SlugTakenError } from "../http/apiErrors";
import { type Clock, systemClock } from "./clock";
import { fromJsonColumn, toJsonColumn } from "./jsonColumns";

interface ProjectSummaryRow {
    id: number;
    slug: string;
    title: string;
    subtitle: string;
    description: string;
    tech_stack: string;
    cover_image: string;
    in_development: number;
    sort_order: number;
}

interface ProjectRow extends ProjectSummaryRow {
    overview: string;
    live_url: string | null;
    github_url: string | null;
    key_features: string;
    walkthrough: string;
    updated_at: string;
}

const SUMMARY_COLUMNS = "id, slug, title, subtitle, description, tech_stack, cover_image, in_development, sort_order";
const PROJECT_COLUMNS = `${SUMMARY_COLUMNS}, overview, live_url, github_url, key_features, walkthrough, updated_at`;

export class ProjectRepository {
    constructor(
        private readonly database: D1Database,
        private readonly currentTime: Clock = systemClock
    ) {}

    async listSummaries(): Promise<ProjectSummary[]> {
        const { results } = await this.database
            .prepare(`SELECT ${SUMMARY_COLUMNS} FROM projects ORDER BY sort_order, id`)
            .all<ProjectSummaryRow>();
        return results.map(toProjectSummary);
    }

    async findBySlug(slug: string): Promise<Project | null> {
        const row = await this.database
            .prepare(`SELECT ${PROJECT_COLUMNS} FROM projects WHERE slug = ?`)
            .bind(slug)
            .first<ProjectRow>();
        return row ? toProject(row) : null;
    }

    async hasSlug(slug: string): Promise<boolean> {
        const row = await this.database.prepare("SELECT 1 FROM projects WHERE slug = ?").bind(slug).first();
        return row !== null;
    }

    async createProject(input: ProjectInput): Promise<Project> {
        const now = this.currentTime();
        const statement = this.database
            .prepare(
                `INSERT INTO projects (slug, title, subtitle, description, overview, live_url, github_url, cover_image,
                                       tech_stack, key_features, walkthrough, in_development, sort_order, created_at, updated_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                 RETURNING ${PROJECT_COLUMNS}`
            )
            .bind(...projectValues(input), now, now);
        const row = await runRejectingDuplicateSlug(input.slug, () => statement.first<ProjectRow>());
        return toProject(row!);
    }

    async updateProject(id: number, input: ProjectInput): Promise<Project> {
        const statement = this.database
            .prepare(
                `UPDATE projects
                 SET slug = ?, title = ?, subtitle = ?, description = ?, overview = ?, live_url = ?, github_url = ?, cover_image = ?,
                     tech_stack = ?, key_features = ?, walkthrough = ?, in_development = ?, sort_order = ?, updated_at = ?
                 WHERE id = ?
                 RETURNING ${PROJECT_COLUMNS}`
            )
            .bind(...projectValues(input), this.currentTime(), id);
        const row = await runRejectingDuplicateSlug(input.slug, () => statement.first<ProjectRow>());
        if (!row)
            throw projectNotFound(id);
        return toProject(row);
    }

    async deleteProject(id: number): Promise<void> {
        const result = await this.database.prepare("DELETE FROM projects WHERE id = ?").bind(id).run();
        if (result.meta.changes === 0)
            throw projectNotFound(id);
    }
}

async function runRejectingDuplicateSlug<Result>(slug: string, query: () => Promise<Result>): Promise<Result> {
    try {
        return await query();
    } catch (error) {
        if (isDuplicateSlugError(error))
            throw new SlugTakenError(slug);
        throw error;
    }
}

function isDuplicateSlugError(error: unknown): boolean {
    return error instanceof Error && error.message.includes("UNIQUE constraint failed: projects.slug");
}

function projectValues(input: ProjectInput) {
    return [
        input.slug,
        input.title,
        input.subtitle,
        input.description,
        input.overview,
        input.liveUrl ?? null,
        input.githubUrl ?? null,
        input.coverImage,
        toJsonColumn(input.techStack),
        toJsonColumn(input.keyFeatures),
        toJsonColumn(input.walkthrough),
        input.inDevelopment ? 1 : 0,
        input.sortOrder,
    ];
}

function toProjectSummary(row: ProjectSummaryRow): ProjectSummary {
    return {
        id: row.id,
        slug: row.slug,
        title: row.title,
        subtitle: row.subtitle,
        description: row.description,
        techStack: fromJsonColumn<string>(row.tech_stack),
        coverImage: row.cover_image,
        inDevelopment: row.in_development === 1,
        sortOrder: row.sort_order,
    };
}

function toProject(row: ProjectRow): Project {
    return {
        ...toProjectSummary(row),
        overview: row.overview,
        liveUrl: row.live_url ?? undefined,
        githubUrl: row.github_url ?? undefined,
        keyFeatures: fromJsonColumn<KeyFeature>(row.key_features),
        walkthrough: fromJsonColumn<WalkthroughStep>(row.walkthrough),
        updatedAt: row.updated_at,
    };
}

function projectNotFound(id: number): NotFoundError {
    return new NotFoundError(`No project has id ${id}`);
}
