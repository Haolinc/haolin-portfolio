import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { sampleProjectSummary } from "@/test/contentFixtures";
import { apiErrorResponse, jsonResponse, stubFetch } from "@/test/fetchStub";
import ProjectSection from "./ProjectSection";

describe("ProjectSection", () => {
    it("shows placeholders while loading", () => {
        stubFetch(() => new Promise<Response>(() => {}));

        render(<ProjectSection/>);

        expect(screen.getAllByTestId("project-placeholder")).toHaveLength(3);
    });

    it("shows a card per project in API order, linking to the project page", async () => {
        stubFetch(() => jsonResponse([
            sampleProjectSummary({ id: 1, slug: "first", title: "First" }),
            sampleProjectSummary({ id: 2, slug: "second", title: "Second", inDevelopment: true }),
        ]));

        render(<ProjectSection/>);

        const links = await screen.findAllByRole("link");
        expect(links.map(link => link.getAttribute("href"))).toEqual(["/project?slug=first", "/project?slug=second"]);
        expect(screen.getByRole("heading", { name: /Second/ })).toHaveTextContent("In Development");
        expect(screen.queryByTestId("project-placeholder")).not.toBeInTheDocument();
    });

    it("limits tech chips to six on large cards and four on small ones", async () => {
        const techStack = ["A", "B", "C", "D", "E", "F", "G"];
        stubFetch(() => jsonResponse([1, 2, 3].map(id => sampleProjectSummary({ id, slug: `p${id}`, title: `P${id}`, techStack }))));

        render(<ProjectSection/>);

        await screen.findAllByRole("link");
        expect(screen.getAllByText("A")).toHaveLength(3);
        expect(screen.getAllByText("F")).toHaveLength(2);
        expect(screen.queryByText("G")).not.toBeInTheDocument();
    });

    it("says so when there are no projects", async () => {
        stubFetch(() => jsonResponse([]));

        render(<ProjectSection/>);

        expect(await screen.findByText("No projects yet.")).toBeInTheDocument();
    });

    it("shows an error with a retry button that loads again", async () => {
        let callCount = 0;
        stubFetch(() => (++callCount === 1 ? apiErrorResponse(500, "internal_error") : jsonResponse([sampleProjectSummary()])));

        render(<ProjectSection/>);

        expect(await screen.findByRole("alert")).toHaveTextContent("Projects could not be loaded right now.");
        await userEvent.click(screen.getByRole("button", { name: "Try again" }));
        expect(await screen.findByRole("link")).toHaveAttribute("href", "/project?slug=job-tracker");
    });
});
