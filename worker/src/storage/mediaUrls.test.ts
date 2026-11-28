import { describe, expect, it } from "vitest";
import { buildMediaUrl } from "./mediaUrls";

describe("buildMediaUrl", () => {
    it("points at the Worker media route by default", () => {
        expect(buildMediaUrl("uploads/abc.png")).toBe("/media/uploads/abc.png");
    });

    it("uses the configured base URL without doubling slashes", () => {
        expect(buildMediaUrl("uploads/abc.png", "https://images.example.com/")).toBe("https://images.example.com/uploads/abc.png");
    });

    it("encodes each part of the key but keeps the slashes", () => {
        expect(buildMediaUrl("projects/my project/a#1.png")).toBe("/media/projects/my%20project/a%231.png");
    });
});
