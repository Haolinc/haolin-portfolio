import { describe, expect, it } from "vitest";
import { jsonResponse, stubFetch } from "@/test/fetchStub";
import { fetchLatestCommitDate, parseGithubRepo } from "./githubCommits";

describe("parseGithubRepo", () => {
    it.each([
        ["https://github.com/Haolinc/job-tracker", "Haolinc/job-tracker"],
        ["https://github.com/Haolinc/job-tracker.git", "Haolinc/job-tracker"],
        ["https://github.com/Haolinc/job-tracker#readme", "Haolinc/job-tracker"],
    ])("reads %s as %s", (url, repo) => {
        expect(parseGithubRepo(url)).toBe(repo);
    });

    it.each([undefined, "", "https://gitlab.com/a/b", "https://github.com/onlyowner"])("gives undefined for %j", url => {
        expect(parseGithubRepo(url)).toBeUndefined();
    });
});

describe("fetchLatestCommitDate", () => {
    it("returns the date part of the latest commit", async () => {
        const fetchMock = stubFetch(() => jsonResponse([{ commit: { committer: { date: "2026-07-17T10:00:00Z" } } }]));

        await expect(fetchLatestCommitDate("a/b")).resolves.toBe("2026-07-17");
        expect(fetchMock.mock.calls[0][0]).toBe("https://api.github.com/repos/a/b/commits?per_page=1");
    });

    it("skips the request when there is no repo", async () => {
        const fetchMock = stubFetch(() => jsonResponse([]));

        await expect(fetchLatestCommitDate(undefined)).resolves.toBeUndefined();
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it.each([
        ["a failed response", () => jsonResponse({}, 403)],
        ["an empty commit list", () => jsonResponse([])],
        ["a network failure", () => { throw new TypeError("offline"); }],
    ])("gives undefined for %s", async (_description, respond) => {
        stubFetch(respond);

        await expect(fetchLatestCommitDate("a/b")).resolves.toBeUndefined();
    });
});
