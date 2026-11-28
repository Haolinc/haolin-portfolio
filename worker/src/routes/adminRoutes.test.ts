import { env } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import type { ApiErrorBody, Project, StoredImage, TimelineEntry, UploadedImage } from "../../../shared/contentTypes";
import { TEST_ADMIN_EMAIL } from "../../test/accessTokens";
import { sampleProject, sampleTimelineEntry } from "../../test/fixtures";
import { createTestApp, jsonBody } from "../../test/testApp";
import { MAX_IMAGE_SIZE_IN_BYTES } from "../storage/imageStorage";

async function errorCode(response: Response): Promise<string> {
    return (await response.json() as ApiErrorBody).error.code;
}

async function errorFields(response: Response): Promise<string[]> {
    return ((await response.json() as ApiErrorBody).error.details ?? []).map(detail => detail.field);
}

async function timelineRowCount(): Promise<number> {
    return (await env.DB.prepare("SELECT COUNT(*) AS count FROM timeline_entries").first<{ count: number }>())!.count;
}

function uploadBody(file: File | string): RequestInit {
    const formData = new FormData();
    formData.append("file", file);
    return { method: "POST", body: formData };
}

describe("admin routes", () => {
    describe("auth", () => {
        it.each([
            ["GET", "/api/admin/session"],
            ["POST", "/api/admin/timeline"],
            ["PUT", "/api/admin/projects/1"],
            ["DELETE", "/api/admin/images/uploads/a.png"],
        ])("rejects %s %s without a token", async (method, path) => {
            const response = await (await createTestApp()).request(path, { method });

            expect(response.status).toBe(401);
            expect(await errorCode(response)).toBe("unauthorized");
        });

        it("changes nothing when an unauthenticated request is rejected", async () => {
            const app = await createTestApp();

            await app.request("/api/admin/timeline", jsonBody(sampleTimelineEntry()));

            expect(await timelineRowCount()).toBe(0);
        });

        it("answers 500 auth_not_configured when the audience is not set", async () => {
            const app = await createTestApp({ ACCESS_AUD: "" });

            const response = await app.requestAsAdmin("/api/admin/session");

            expect(response.status).toBe(500);
            expect(await errorCode(response)).toBe("auth_not_configured");
        });

        it("returns the signed in email from /session and marks responses no-store", async () => {
            const response = await (await createTestApp()).requestAsAdmin("/api/admin/session");

            expect(response.status).toBe(200);
            expect(response.headers.get("Cache-Control")).toBe("no-store");
            expect(await response.json()).toEqual({ email: TEST_ADMIN_EMAIL });
        });
    });

    describe("timeline", () => {
        it("creates an entry with 201 and shows it in the public list", async () => {
            const app = await createTestApp();

            const response = await app.requestAsAdmin("/api/admin/timeline", jsonBody(sampleTimelineEntry()));

            expect(response.status).toBe(201);
            const created = await response.json() as TimelineEntry;
            expect(created.id).toEqual(expect.any(Number));
            const publicList = await (await app.request("/api/timeline")).json() as TimelineEntry[];
            expect(publicList).toEqual([created]);
        });

        it("updates an entry with 200", async () => {
            const app = await createTestApp();
            const created = await (await app.requestAsAdmin("/api/admin/timeline", jsonBody(sampleTimelineEntry()))).json() as TimelineEntry;

            const response = await app.requestAsAdmin(`/api/admin/timeline/${created.id}`, jsonBody(sampleTimelineEntry({ title: "Lead" }), "PUT"));

            expect(response.status).toBe(200);
            expect((await response.json() as TimelineEntry).title).toBe("Lead");
        });

        it("answers 404 when updating a missing entry", async () => {
            const response = await (await createTestApp()).requestAsAdmin("/api/admin/timeline/999", jsonBody(sampleTimelineEntry(), "PUT"));

            expect(response.status).toBe(404);
            expect(await errorCode(response)).toBe("not_found");
        });

        it("deletes an entry with 204", async () => {
            const app = await createTestApp();
            const created = await (await app.requestAsAdmin("/api/admin/timeline", jsonBody(sampleTimelineEntry()))).json() as TimelineEntry;

            const response = await app.requestAsAdmin(`/api/admin/timeline/${created.id}`, { method: "DELETE" });

            expect(response.status).toBe(204);
            expect(await timelineRowCount()).toBe(0);
        });

        it("answers 404 when deleting a missing entry", async () => {
            const response = await (await createTestApp()).requestAsAdmin("/api/admin/timeline/999", { method: "DELETE" });

            expect(response.status).toBe(404);
        });

        it("answers 400 for a non numeric id", async () => {
            const response = await (await createTestApp()).requestAsAdmin("/api/admin/timeline/abc", { method: "DELETE" });

            expect(response.status).toBe(400);
            expect(await errorFields(response)).toEqual(["id"]);
        });

        it("answers 400 for a body that is not JSON", async () => {
            const response = await (await createTestApp()).requestAsAdmin("/api/admin/timeline", { method: "POST", body: "{oops" });

            expect(response.status).toBe(400);
            expect(await errorCode(response)).toBe("validation_failed");
        });
    });

    describe("projects", () => {
        it("creates, updates, and deletes a project", async () => {
            const app = await createTestApp();

            const createResponse = await app.requestAsAdmin("/api/admin/projects", jsonBody(sampleProject()));
            expect(createResponse.status).toBe(201);
            const created = await createResponse.json() as Project;

            const updateResponse = await app.requestAsAdmin(`/api/admin/projects/${created.id}`, jsonBody(sampleProject({ title: "Renamed" }), "PUT"));
            expect(updateResponse.status).toBe(200);
            expect((await updateResponse.json() as Project).title).toBe("Renamed");

            const deleteResponse = await app.requestAsAdmin(`/api/admin/projects/${created.id}`, { method: "DELETE" });
            expect(deleteResponse.status).toBe(204);
            expect((await app.request("/api/projects/job-tracker")).status).toBe(404);
        });

        it("moves updatedAt forward on update", async () => {
            const app = await createTestApp();
            const created = await (await app.requestAsAdmin("/api/admin/projects", jsonBody(sampleProject()))).json() as Project;

            await app.requestAsAdmin(`/api/admin/projects/${created.id}`, jsonBody(sampleProject(), "PUT"));

            const fetched = await (await app.request("/api/projects/job-tracker")).json() as Project;
            expect(fetched.updatedAt >= created.updatedAt).toBe(true);
        });

        it("renames a slug so only the new one is found", async () => {
            const app = await createTestApp();
            const created = await (await app.requestAsAdmin("/api/admin/projects", jsonBody(sampleProject({ slug: "old" })))).json() as Project;

            await app.requestAsAdmin(`/api/admin/projects/${created.id}`, jsonBody(sampleProject({ slug: "new" }), "PUT"));

            expect((await app.request("/api/projects/new")).status).toBe(200);
            expect((await app.request("/api/projects/old")).status).toBe(404);
        });

        it("answers 400 naming the title when it is missing", async () => {
            const withoutTitle: Partial<ReturnType<typeof sampleProject>> = sampleProject();
            delete withoutTitle.title;

            const response = await (await createTestApp()).requestAsAdmin("/api/admin/projects", jsonBody(withoutTitle));

            expect(response.status).toBe(400);
            expect(await errorFields(response)).toEqual(["title"]);
        });

        it("answers 400 naming the slug when it is invalid", async () => {
            const response = await (await createTestApp()).requestAsAdmin("/api/admin/projects", jsonBody(sampleProject({ slug: "Job Tracker" })));

            expect(response.status).toBe(400);
            expect(await errorFields(response)).toEqual(["slug"]);
        });

        it("answers 409 slug_taken for a duplicate slug", async () => {
            const app = await createTestApp();
            await app.requestAsAdmin("/api/admin/projects", jsonBody(sampleProject({ slug: "lilybloom" })));

            const response = await app.requestAsAdmin("/api/admin/projects", jsonBody(sampleProject({ slug: "lilybloom" })));

            expect(response.status).toBe(409);
            expect(await errorCode(response)).toBe("slug_taken");
        });
    });

    describe("images", () => {
        it("uploads a PNG and returns its key and media URL", async () => {
            const app = await createTestApp();

            const response = await app.requestAsAdmin("/api/admin/images", uploadBody(new File([new Uint8Array(200 * 1024)], "a.png", { type: "image/png" })));

            expect(response.status).toBe(201);
            const uploaded = await response.json() as UploadedImage;
            expect(uploaded.key).toMatch(/\.png$/);
            expect(uploaded.url).toMatch(/^\/media\//);
        });

        it("accepts a GIF", async () => {
            const response = await (await createTestApp()).requestAsAdmin("/api/admin/images", uploadBody(new File(["gif"], "a.gif", { type: "image/gif" })));

            expect(response.status).toBe(201);
        });

        it("answers 400 unsupported_image_type for a PDF", async () => {
            const response = await (await createTestApp()).requestAsAdmin("/api/admin/images", uploadBody(new File(["pdf"], "a.pdf", { type: "application/pdf" })));

            expect(response.status).toBe(400);
            expect(await errorCode(response)).toBe("unsupported_image_type");
        });

        it("answers 413 image_too_large over 5 MB", async () => {
            const tooLarge = new File([new Uint8Array(MAX_IMAGE_SIZE_IN_BYTES + 1)], "big.png", { type: "image/png" });

            const response = await (await createTestApp()).requestAsAdmin("/api/admin/images", uploadBody(tooLarge));

            expect(response.status).toBe(413);
            expect(await errorCode(response)).toBe("image_too_large");
        });

        it.each([
            ["a text field instead of a file", uploadBody("just text")],
            ["a JSON body", jsonBody({ file: "x" })],
        ])("answers 400 validation_failed for %s", async (_description, init) => {
            const response = await (await createTestApp()).requestAsAdmin("/api/admin/images", init);

            expect(response.status).toBe(400);
            expect(await errorFields(response)).toEqual(["file"]);
        });

        it("lists and deletes images, and deleting twice still answers 204", async () => {
            const app = await createTestApp();
            const uploaded = await (await app.requestAsAdmin("/api/admin/images", uploadBody(new File(["x"], "a.png", { type: "image/png" })))).json() as UploadedImage;

            const listed = await (await app.requestAsAdmin("/api/admin/images")).json() as StoredImage[];
            expect(listed.map(image => image.key)).toEqual([uploaded.key]);

            expect((await app.requestAsAdmin(`/api/admin/images/${uploaded.key}`, { method: "DELETE" })).status).toBe(204);
            expect((await app.requestAsAdmin(`/api/admin/images/${uploaded.key}`, { method: "DELETE" })).status).toBe(204);
            expect(await (await app.requestAsAdmin("/api/admin/images")).json()).toEqual([]);
            expect((await app.request(uploaded.url)).status).toBe(404);
        });
    });
});
