import { env } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import { sampleProject } from "../test/fixtures";
import { createTestApp } from "../test/testApp";
import { ProjectRepository } from "./repositories/projectRepository";
import { legacyProjectSlug, projectPagePath } from "./routes/siteFallback";

describe("site fallback", () => {
    it("redirects an old /<slug> link to the project page when the project exists", async () => {
        await new ProjectRepository(env.DB).createProject(sampleProject({ slug: "lilybloom" }));

        const response = await (await createTestApp()).request("/lilybloom");

        expect(response.status).toBe(301);
        expect(response.headers.get("Location")).toBe("/project?slug=lilybloom");
    });

    it("serves the site's 404 page with status 404 for unknown paths", async () => {
        const app = await createTestApp();

        const response = await app.request("/not-a-project");

        expect(response.status).toBe(404);
        expect(response.headers.get("Content-Type")).toBe("text/html");
        expect(await response.text()).toBe("<h1>404 page</h1>");
        expect(app.assets.requestedPaths).toEqual(["/404"]);
    });

    it("serves the 404 page for deeper unknown paths without touching the database", async () => {
        const app = await createTestApp({ DB: undefined as unknown as D1Database });

        const response = await app.request("/a/b/c");

        expect(response.status).toBe(404);
    });

    it("does not redirect non GET requests", async () => {
        await new ProjectRepository(env.DB).createProject(sampleProject({ slug: "lilybloom" }));
        const app = await createTestApp();

        const response = await app.request("/lilybloom", { method: "POST" });

        expect(response.status).toBe(404);
    });
});

describe("legacyProjectSlug", () => {
    it.each([["/job-tracker", "job-tracker"], ["/job-tracker/", "job-tracker"]])("reads %j as %j", (pathname, slug) => {
        expect(legacyProjectSlug(pathname)).toBe(slug);
    });

    it.each(["/", "/a/b", "/Job", "/_next/x.js", "/favicon.ico"])("ignores %j", pathname => {
        expect(legacyProjectSlug(pathname)).toBeUndefined();
    });
});

describe("projectPagePath", () => {
    it("builds the query string URL", () => {
        expect(projectPagePath("job-tracker")).toBe("/project?slug=job-tracker");
    });
});

describe("CORS", () => {
    it("allows a configured origin", async () => {
        const app = await createTestApp({ CORS_ALLOWED_ORIGINS: "http://localhost:3000, http://localhost:3001" });

        const response = await app.request("/api/timeline", { headers: { Origin: "http://localhost:3001" } });

        expect(response.headers.get("Access-Control-Allow-Origin")).toBe("http://localhost:3001");
    });

    it("answers preflight requests for a configured origin", async () => {
        const app = await createTestApp({ CORS_ALLOWED_ORIGINS: "http://localhost:3000" });

        const response = await app.request("/api/admin/projects", {
            method: "OPTIONS",
            headers: { Origin: "http://localhost:3000", "Access-Control-Request-Method": "PUT" },
        });

        expect(response.status).toBe(204);
        expect(response.headers.get("Access-Control-Allow-Methods")).toContain("PUT");
    });

    it("sends no CORS header for other origins or when nothing is configured", async () => {
        const configured = await createTestApp({ CORS_ALLOWED_ORIGINS: "http://localhost:3000" });
        const unconfigured = await createTestApp();

        const fromOtherOrigin = await configured.request("/api/timeline", { headers: { Origin: "https://evil.example" } });
        const withNothingConfigured = await unconfigured.request("/api/timeline", { headers: { Origin: "http://localhost:3000" } });

        expect(fromOtherOrigin.headers.get("Access-Control-Allow-Origin")).toBeNull();
        expect(withNothingConfigured.headers.get("Access-Control-Allow-Origin")).toBeNull();
    });
});
