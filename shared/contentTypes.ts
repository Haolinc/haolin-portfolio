// Shapes the API returns. The site's API client and the Worker both use these.
import type { ProjectInput, TimelineEntryInput, ValidationIssue } from "./contentSchemas";

export interface TimelineEntry extends TimelineEntryInput {
    id: number;
}

export interface Project extends ProjectInput {
    id: number;
    /** ISO timestamp of the last save. */
    updatedAt: string;
}

export type ProjectSummary = Pick<
    Project,
    "id" | "slug" | "title" | "subtitle" | "description" | "techStack" | "coverImage" | "inDevelopment" | "sortOrder"
>;

export interface StoredImage {
    key: string;
    url: string;
    sizeInBytes: number;
    uploadedAt: string;
}

export interface UploadedImage {
    key: string;
    url: string;
}

export interface AdminSession {
    email: string;
}

export type ApiErrorCode =
    | "not_found"
    | "validation_failed"
    | "slug_taken"
    | "unauthorized"
    | "auth_not_configured"
    | "unsupported_image_type"
    | "image_too_large"
    | "internal_error";

export interface ApiErrorBody {
    error: {
        code: ApiErrorCode;
        message: string;
        details?: ValidationIssue[];
    };
}
