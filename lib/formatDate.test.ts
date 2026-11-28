import { describe, expect, it } from "vitest";
import { formatDate } from "./formatDate";
import { projectPageHref } from "./sitePaths";

describe("formatDate", () => {
    it.each([
        ["2026-07-17", "Jul 17, 2026"],
        ["2026-01-05T23:59:59.000Z", "Jan 5, 2026"],
        ["2025-12-31", "Dec 31, 2025"],
    ])("formats %s as %s", (isoDate, expected) => {
        expect(formatDate(isoDate)).toBe(expected);
    });

    it.each(["", "soon", "2026-13-01"])("returns %j unchanged when it cannot be read", value => {
        expect(formatDate(value)).toBe(value);
    });
});

describe("projectPageHref", () => {
    it("puts the slug in the query string", () => {
        expect(projectPageHref("job-tracker")).toBe("/project?slug=job-tracker");
    });
});
