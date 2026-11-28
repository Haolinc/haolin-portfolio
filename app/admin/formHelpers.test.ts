import { describe, expect, it } from "vitest";
import { errorFor, linesToList, listToLines, textToSortOrder, toFieldErrors } from "./formHelpers";

describe("toFieldErrors", () => {
    it("keys messages by field and keeps the first message per field", () => {
        const fieldErrors = toFieldErrors([
            { field: "title", message: "Required" },
            { field: "title", message: "Too short" },
            { field: "keyFeatures.0.body", message: "Required" },
        ]);

        expect(fieldErrors).toEqual({ title: "Required", "keyFeatures.0.body": "Required" });
    });
});

describe("errorFor", () => {
    const fieldErrors = { title: "Required", "duties.2": "Required", "keyFeatures.0.header": "Missing" };

    it("finds an exact field", () => {
        expect(errorFor(fieldErrors, "title")).toBe("Required");
    });

    it("finds an error inside a list field", () => {
        expect(errorFor(fieldErrors, "duties")).toBe("Required");
    });

    it("does not match a field that only shares a prefix", () => {
        expect(errorFor({ titleSuffix: "x" }, "title")).toBeUndefined();
    });

    it("gives undefined for a field without errors", () => {
        expect(errorFor(fieldErrors, "company")).toBeUndefined();
    });
});

describe("linesToList and listToLines", () => {
    it("splits lines, trims them, and drops blank ones", () => {
        expect(linesToList("  React \n\nSQLite\n")).toEqual(["React", "SQLite"]);
    });

    it("round trips a list", () => {
        expect(linesToList(listToLines(["a", "b"]))).toEqual(["a", "b"]);
    });
});

describe("textToSortOrder", () => {
    it.each([["", 0], ["  ", 0], ["3", 3], ["-1", -1], ["1.5", 1.5]])("reads %j as %j", (text, expected) => {
        expect(textToSortOrder(text)).toBe(expected);
    });

    it("gives NaN for text so the schema can reject it", () => {
        expect(textToSortOrder("abc")).toBeNaN();
    });
});
