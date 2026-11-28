import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { sampleTimelineEntry } from "@/test/contentFixtures";
import { apiErrorResponse, jsonResponse, stubFetch } from "@/test/fetchStub";
import TimelineSection from "./TimelineSection";

describe("TimelineSection", () => {
    it("shows placeholders while loading", () => {
        stubFetch(() => new Promise<Response>(() => {}));

        render(<TimelineSection/>);

        expect(screen.getAllByTestId("timeline-placeholder")).toHaveLength(2);
    });

    it("shows each entry with its company, dates, duties, and skills in API order", async () => {
        stubFetch(() => jsonResponse([
            sampleTimelineEntry({ id: 1, title: "Newest", company: "Indie", location: "Remote", dateRange: "2024 to now", duties: ["Shipped"], skills: ["Go"] }),
            sampleTimelineEntry({ id: 2, title: "Older", company: "Axoni" }),
        ]));

        render(<TimelineSection/>);

        const headings = await screen.findAllByRole("heading", { level: 3 });
        expect(headings.map(heading => heading.textContent)).toEqual(["Newest", "Older"]);
        expect(screen.getByText("Indie • Remote")).toBeInTheDocument();
        expect(screen.getByText("2024 to now")).toBeInTheDocument();
        expect(screen.getByText("Shipped")).toBeInTheDocument();
        expect(screen.getByText("Go")).toBeInTheDocument();
    });

    it("shows an error message when the API fails", async () => {
        stubFetch(() => apiErrorResponse(500, "internal_error"));

        render(<TimelineSection/>);

        expect(await screen.findByRole("alert")).toHaveTextContent("Experience could not be loaded right now.");
        expect(screen.queryByTestId("timeline-placeholder")).not.toBeInTheDocument();
    });
});
