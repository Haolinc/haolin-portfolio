// Typed calls to the Worker API, used by the public pages and the admin page.
import type { ProjectInput, TimelineEntryInput, ValidationIssue } from "@/shared/contentSchemas";
import type {
    AdminSession,
    ApiErrorBody,
    ApiErrorCode,
    Project,
    ProjectSummary,
    StoredImage,
    TimelineEntry,
    UploadedImage,
} from "@/shared/contentTypes";

/** Empty in production so calls go to the same origin. Set to http://localhost:8787 when running `next dev`. */
const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "";

export type ApiRequestErrorCode = ApiErrorCode | "network_error" | "unexpected_response";

export class ApiRequestError extends Error {
    constructor(
        readonly status: number,
        readonly code: ApiRequestErrorCode,
        message: string,
        readonly details: ValidationIssue[] = []
    ) {
        super(message);
        this.name = "ApiRequestError";
    }
}

export function apiUrl(path: string, baseUrl: string = API_BASE_URL): string {
    return `${baseUrl.replace(/\/+$/, "")}${path}`;
}

/** Images stored in R2 are served by the Worker, so /media paths follow the API base URL (only differs under `next dev`). */
export function mediaUrl(imagePath: string, baseUrl: string = API_BASE_URL): string {
    return imagePath.startsWith("/media/") ? apiUrl(imagePath, baseUrl) : imagePath;
}

function isApiErrorBody(body: unknown): body is ApiErrorBody {
    const error = (body as ApiErrorBody | null)?.error;
    return typeof error?.code === "string" && typeof error.message === "string";
}

async function toApiRequestError(response: Response): Promise<ApiRequestError> {
    const body: unknown = await response.json().catch(() => null);
    if (isApiErrorBody(body))
        return new ApiRequestError(response.status, body.error.code, body.error.message, body.error.details);
    return new ApiRequestError(response.status, "unexpected_response", `The server answered ${response.status}`);
}

async function requestJson<Result>(path: string, init: RequestInit = {}): Promise<Result> {
    let response: Response;
    try {
        response = await fetch(apiUrl(path), init);
    } catch {
        // Also what happens when an expired Cloudflare Access session redirects an admin call to the login page.
        throw new ApiRequestError(0, "network_error", "Could not reach the server. Check your connection or reload the page to sign in again.");
    }
    if (!response.ok)
        throw await toApiRequestError(response);
    if (response.status === 204)
        return undefined as Result;
    return response.json() as Promise<Result>;
}

function sendJson<Result>(path: string, method: "POST" | "PUT", body: unknown): Promise<Result> {
    return requestJson<Result>(path, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        cache: "no-store",
    });
}

const freshRead: RequestInit = { cache: "no-store" };

export const publicApi = {
    fetchTimeline: () => requestJson<TimelineEntry[]>("/api/timeline"),
    fetchProjectSummaries: () => requestJson<ProjectSummary[]>("/api/projects"),
    fetchProject: (slug: string) => requestJson<Project>(`/api/projects/${encodeURIComponent(slug)}`),
};

/** Admin calls always skip the browser cache so the admin sees what was just saved. */
export const adminApi = {
    fetchSession: () => requestJson<AdminSession>("/api/admin/session", freshRead),

    fetchTimeline: () => requestJson<TimelineEntry[]>("/api/timeline", freshRead),
    createTimelineEntry: (input: TimelineEntryInput) => sendJson<TimelineEntry>("/api/admin/timeline", "POST", input),
    updateTimelineEntry: (id: number, input: TimelineEntryInput) => sendJson<TimelineEntry>(`/api/admin/timeline/${id}`, "PUT", input),
    deleteTimelineEntry: (id: number) => requestJson<void>(`/api/admin/timeline/${id}`, { method: "DELETE" }),

    fetchProjectSummaries: () => requestJson<ProjectSummary[]>("/api/projects", freshRead),
    fetchProject: (slug: string) => requestJson<Project>(`/api/projects/${encodeURIComponent(slug)}`, freshRead),
    createProject: (input: ProjectInput) => sendJson<Project>("/api/admin/projects", "POST", input),
    updateProject: (id: number, input: ProjectInput) => sendJson<Project>(`/api/admin/projects/${id}`, "PUT", input),
    deleteProject: (id: number) => requestJson<void>(`/api/admin/projects/${id}`, { method: "DELETE" }),

    listImages: () => requestJson<StoredImage[]>("/api/admin/images", freshRead),
    uploadImage: (file: File) => {
        const formData = new FormData();
        formData.append("file", file);
        return requestJson<UploadedImage>("/api/admin/images", { method: "POST", body: formData });
    },
    deleteImage: (key: string) => requestJson<void>(`/api/admin/images/${key.split("/").map(encodeURIComponent).join("/")}`, { method: "DELETE" }),
};
