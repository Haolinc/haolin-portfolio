import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { sampleProject } from "@/test/contentFixtures";
import { apiErrorResponse, jsonResponse, stubFetch } from "@/test/fetchStub";
import ProjectPageContent from "./ProjectPageContent";

const searchParams = vi.hoisted(() => ({ current: new URLSearchParams() }));

vi.mock("next/navigation", () => ({ useSearchParams: () => searchParams.current }));

function openWithQuery(query: string) {
    searchParams.current = new URLSearchParams(query);
    return render(<ProjectPageContent/>);
}

/** Answers the project API from `respondToProject`, and the GitHub commit lookup with nothing. */
function stubProjectApi(respondToProject: () => Response) {
    return stubFetch(url => (url.startsWith("https://api.github.com") ? jsonResponse([]) : respondToProject()));
}

describe("ProjectPageContent", () => {
    beforeEach(() => {
        searchParams.current = new URLSearchParams();
    });

    it("shows a placeholder while the project loads", () => {
        stubFetch(() => new Promise<Response>(() => {}));

        openWithQuery("slug=job-tracker");

        expect(screen.getByTestId("project-page-placeholder")).toBeInTheDocument();
    });

    it("shows the hero, overview, features, walkthrough, and tech stack for a known slug", async () => {
        const fetchMock = stubProjectApi(() => jsonResponse(sampleProject()));

        openWithQuery("slug=job-tracker");

        expect(await screen.findByRole("heading", { level: 1, name: "Job Tracker" })).toBeInTheDocument();
        expect(screen.getByText("A longer overview")).toBeInTheDocument();
        expect(screen.getByText("Syncs with Gmail")).toBeInTheDocument();
        expect(screen.getByRole("heading", { name: "Board" })).toBeInTheDocument();
        expect(screen.getByText("SQLite")).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Github Source Code" })).toHaveAttribute("href", "https://github.com/example/job-tracker");
        expect(screen.queryByRole("link", { name: "See Live Website" })).not.toBeInTheDocument();
        expect(fetchMock.mock.calls[0][0]).toBe("/api/projects/job-tracker");
    });

    it("hides sections the project has no content for", async () => {
        stubProjectApi(() => jsonResponse(sampleProject({ overview: "", keyFeatures: [], walkthrough: [] })));

        openWithQuery("slug=job-tracker");

        await screen.findByRole("heading", { level: 1 });
        expect(screen.queryByRole("heading", { name: "Overview" })).not.toBeInTheDocument();
        expect(screen.queryByRole("heading", { name: "Key Features" })).not.toBeInTheDocument();
        expect(screen.queryByRole("heading", { name: "Project Walkthrough" })).not.toBeInTheDocument();
    });

    it("shows not found with a link home for an unknown slug", async () => {
        stubProjectApi(() => apiErrorResponse(404, "not_found"));

        openWithQuery("slug=nope");

        expect(await screen.findByRole("heading", { name: "Project not found" })).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Back to Home Page" })).toHaveAttribute("href", "/home");
    });

    it("shows not found without calling the API when the slug is missing", async () => {
        const fetchMock = stubFetch(() => jsonResponse({}));

        openWithQuery("");

        expect(await screen.findByRole("heading", { name: "Project not found" })).toBeInTheDocument();
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it("shows a retry message for other errors", async () => {
        stubProjectApi(() => apiErrorResponse(500, "internal_error"));

        openWithQuery("slug=job-tracker");

        expect(await screen.findByRole("alert")).toHaveTextContent("This project could not be loaded right now.");
    });
});
