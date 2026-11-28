import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { jsonResponse, stubFetch } from "@/test/fetchStub";
import ProjectDates from "./ProjectDates";

describe("ProjectDates", () => {
    it("shows the last page edit from updatedAt and the latest GitHub commit", async () => {
        stubFetch(() => jsonResponse([{ commit: { committer: { date: "2026-08-02T09:00:00Z" } } }]));

        render(<ProjectDates updatedAt="2026-07-17T10:00:00.000Z" githubUrl="https://github.com/a/b"/>);

        expect(screen.getByText("Last page edit Jul 17, 2026")).toBeInTheDocument();
        expect(await screen.findByText("Last github commit Aug 2, 2026")).toBeInTheDocument();
    });

    it("shows only the page edit date when the project has no GitHub link", () => {
        const fetchMock = stubFetch(() => jsonResponse([]));

        render(<ProjectDates updatedAt="2026-07-17T10:00:00.000Z"/>);

        expect(screen.getByText("Last page edit Jul 17, 2026")).toBeInTheDocument();
        expect(screen.queryByText(/Last github commit/)).not.toBeInTheDocument();
        expect(fetchMock).not.toHaveBeenCalled();
    });
});
