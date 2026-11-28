import { describe, expect, it } from "vitest";
import { apiErrorResponse, jsonResponse, stubFetch } from "@/test/fetchStub";
import { adminApi, ApiRequestError, apiUrl, mediaUrl, publicApi } from "./apiClient";

function requestInit(fetchMock: ReturnType<typeof stubFetch>, callIndex = 0): RequestInit {
    return fetchMock.mock.calls[callIndex][1] ?? {};
}

async function caughtError(action: Promise<unknown>): Promise<ApiRequestError> {
    const error = await action.catch(caught => caught);
    expect(error).toBeInstanceOf(ApiRequestError);
    return error as ApiRequestError;
}

describe("apiUrl", () => {
    it("uses a relative path when no base URL is set", () => {
        expect(apiUrl("/api/timeline", "")).toBe("/api/timeline");
    });

    it("joins a base URL without doubling the slash", () => {
        expect(apiUrl("/api/timeline", "http://localhost:8787/")).toBe("http://localhost:8787/api/timeline");
    });
});

describe("mediaUrl", () => {
    it("points /media paths at the API base URL", () => {
        expect(mediaUrl("/media/uploads/a.png", "http://localhost:8787")).toBe("http://localhost:8787/media/uploads/a.png");
    });

    it.each(["/images/not_available.png", "https://cdn.example.com/a.png"])("leaves %s alone", imagePath => {
        expect(mediaUrl(imagePath, "http://localhost:8787")).toBe(imagePath);
    });

    it("keeps /media paths relative in production", () => {
        expect(mediaUrl("/media/uploads/a.png", "")).toBe("/media/uploads/a.png");
    });
});

describe("publicApi", () => {
    it("fetches the timeline and returns the parsed body", async () => {
        const fetchMock = stubFetch(() => jsonResponse([{ id: 1 }]));

        await expect(publicApi.fetchTimeline()).resolves.toEqual([{ id: 1 }]);
        expect(fetchMock).toHaveBeenCalledWith("/api/timeline", {});
    });

    it("encodes the slug in the project URL", async () => {
        const fetchMock = stubFetch(() => jsonResponse({}));

        await publicApi.fetchProject("a b");

        expect(fetchMock.mock.calls[0][0]).toBe("/api/projects/a%20b");
    });

    it("turns an API error body into an ApiRequestError with code and details", async () => {
        const details = [{ field: "title", message: "Required" }];
        stubFetch(() => apiErrorResponse(400, "validation_failed", "The request is not valid", details));

        const error = await caughtError(publicApi.fetchProjectSummaries());

        expect(error).toMatchObject({ status: 400, code: "validation_failed", message: "The request is not valid", details });
    });

    it("reports a non JSON error response as unexpected_response", async () => {
        stubFetch(() => new Response("<html>Bad gateway</html>", { status: 502 }));

        const error = await caughtError(publicApi.fetchTimeline());

        expect(error).toMatchObject({ status: 502, code: "unexpected_response", details: [] });
    });

    it("reports a failed connection as network_error", async () => {
        stubFetch(() => { throw new TypeError("Failed to fetch"); });

        const error = await caughtError(publicApi.fetchTimeline());

        expect(error.code).toBe("network_error");
        expect(error.message).toContain("reload the page");
    });
});

describe("adminApi", () => {
    it("reads lists without the browser cache", async () => {
        const fetchMock = stubFetch(() => jsonResponse([]));

        await adminApi.fetchProjectSummaries();

        expect(fetchMock).toHaveBeenCalledWith("/api/projects", { cache: "no-store" });
    });

    it("sends JSON when creating a timeline entry", async () => {
        const fetchMock = stubFetch(() => jsonResponse({ id: 3 }, 201));
        const input = { company: "A", title: "B", location: "C", dateRange: "D", duties: [], skills: [], sortOrder: 0 };

        await expect(adminApi.createTimelineEntry(input)).resolves.toEqual({ id: 3 });

        const init = requestInit(fetchMock);
        expect(fetchMock.mock.calls[0][0]).toBe("/api/admin/timeline");
        expect(init).toMatchObject({ method: "POST", headers: { "Content-Type": "application/json" }, cache: "no-store" });
        expect(JSON.parse(init.body as string)).toEqual(input);
    });

    it("uses PUT with the id when updating a project", async () => {
        const fetchMock = stubFetch(() => jsonResponse({ id: 7 }));

        await adminApi.updateProject(7, {} as never);

        expect(fetchMock.mock.calls[0][0]).toBe("/api/admin/projects/7");
        expect(requestInit(fetchMock).method).toBe("PUT");
    });

    it("resolves to undefined for a 204 delete", async () => {
        stubFetch(() => new Response(null, { status: 204 }));

        await expect(adminApi.deleteTimelineEntry(4)).resolves.toBeUndefined();
    });

    it("uploads an image as multipart form data in a field named file", async () => {
        const fetchMock = stubFetch(() => jsonResponse({ key: "uploads/a.png", url: "/media/uploads/a.png" }, 201));
        const file = new File(["x"], "a.png", { type: "image/png" });

        await adminApi.uploadImage(file);

        const body = requestInit(fetchMock).body as FormData;
        expect(body.get("file")).toBeInstanceOf(File);
    });

    it("keeps the slashes of an image key when deleting", async () => {
        const fetchMock = stubFetch(() => new Response(null, { status: 204 }));

        await adminApi.deleteImage("projects/my demo/cover.png");

        expect(fetchMock.mock.calls[0][0]).toBe("/api/admin/images/projects/my%20demo/cover.png");
    });
});
