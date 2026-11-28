import { env } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import { createTestApp } from "../../test/testApp";
import { cacheControlForImage } from "./mediaRoutes";

async function storeImage(key: string, contentType = "image/png") {
    await env.MEDIA_BUCKET.put(key, new Uint8Array([1, 2, 3]), { httpMetadata: { contentType } });
}

describe("GET /media/:key", () => {
    it("serves a stored image with its type, an ETag, and a long cache header", async () => {
        await storeImage("uploads/abc.png");

        const response = await (await createTestApp()).request("/media/uploads/abc.png");

        expect(response.status).toBe(200);
        expect(response.headers.get("Content-Type")).toBe("image/png");
        expect(response.headers.get("ETag")).toMatch(/^".+"$/);
        expect(response.headers.get("Cache-Control")).toBe("public, max-age=31536000, immutable");
        expect(new Uint8Array(await response.arrayBuffer())).toEqual(new Uint8Array([1, 2, 3]));
    });

    it("answers 304 with no body when If-None-Match matches", async () => {
        await storeImage("uploads/abc.png");
        const app = await createTestApp();
        const etag = (await app.request("/media/uploads/abc.png")).headers.get("ETag")!;

        const response = await app.request("/media/uploads/abc.png", { headers: { "If-None-Match": etag } });

        expect(response.status).toBe(304);
        expect(response.headers.get("ETag")).toBe(etag);
        expect(await response.text()).toBe("");
    });

    it("answers 404 for an unknown key", async () => {
        const response = await (await createTestApp()).request("/media/uploads/missing.png");

        expect(response.status).toBe(404);
    });
});

describe("cacheControlForImage", () => {
    it("lets browsers keep uploads forever because their keys are never reused", () => {
        expect(cacheControlForImage("uploads/abc.png")).toBe("public, max-age=31536000, immutable");
    });

    it("gives seeded images 30 days since a later seed may overwrite them", () => {
        expect(cacheControlForImage("projects/demo/cover.png")).toBe("public, max-age=2592000");
    });
});
