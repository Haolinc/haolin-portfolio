import path from "node:path";
import { describe, expect, it } from "vitest";
import { contentTypeForFile, seedImageKey } from "./seedImages";
import { readSeedTarget } from "./seedSettings";

describe("contentTypeForFile", () => {
    it.each([
        ["cover.png", "image/png"],
        ["cover.JPG", "image/jpeg"],
        ["cover.jpeg", "image/jpeg"],
        ["arena.gif", "image/gif"],
        ["shot.webp", "image/webp"],
    ])("gives %s the type %s", (fileName, contentType) => {
        expect(contentTypeForFile(fileName)).toBe(contentType);
    });

    it.each(["notes.txt", ".DS_Store", "projects"])("skips %s", fileName => {
        expect(contentTypeForFile(fileName)).toBeUndefined();
    });
});

describe("seedImageKey", () => {
    it("uses forward slashes whatever the platform", () => {
        expect(seedImageKey(path.join("projects", "job-tracker", "cover.png"))).toBe("projects/job-tracker/cover.png");
        expect(seedImageKey("projects\\job-tracker\\cover.png")).toBe("projects/job-tracker/cover.png");
    });
});

describe("readSeedTarget", () => {
    it.each([[["--local"], "--local"], [["--remote"], "--remote"]])("reads %j", (commandLineArguments, target) => {
        expect(readSeedTarget(commandLineArguments)).toBe(target);
    });

    it("insists on an explicit target so nothing hits production by accident", () => {
        expect(() => readSeedTarget([])).toThrow("Pass --local or --remote");
    });
});
