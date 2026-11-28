import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { TimelineEntry } from "@/shared/contentTypes";
import { sampleTimelineEntry } from "@/test/contentFixtures";
import { apiErrorResponse, jsonResponse, requestsTo, sentJson, stubFetchRoutes } from "@/test/fetchStub";
import TimelinePanel from "./TimelinePanel";

function stubTimelineApi(initialEntries: TimelineEntry[]) {
    let entries = initialEntries;
    const fetchMock = stubFetchRoutes({
        "GET /api/timeline": () => jsonResponse(entries),
        "POST /api/admin/timeline": init => {
            const created = { id: 99, ...JSON.parse(String(init.body)) };
            entries = [...entries, created];
            return jsonResponse(created, 201);
        },
        "PUT /api/admin/timeline/1": init => {
            const updated = { id: 1, ...JSON.parse(String(init.body)) };
            entries = entries.map(entry => (entry.id === 1 ? updated : entry));
            return jsonResponse(updated);
        },
        "DELETE /api/admin/timeline/1": () => {
            entries = entries.filter(entry => entry.id !== 1);
            return new Response(null, { status: 204 });
        },
    });
    return fetchMock;
}

async function fillNewEntry(user: ReturnType<typeof userEvent.setup>) {
    const form = screen.getByRole("form", { name: "Timeline entry" });
    await user.type(within(form).getByLabelText("Company"), "Globex");
    await user.type(within(form).getByLabelText("Title"), "Engineer");
    await user.type(within(form).getByLabelText("Location"), "Remote");
    await user.type(within(form).getByLabelText("Date range"), "2020");
    await user.type(within(form).getByLabelText("Duties"), "Built it{enter}Ran it");
    return form;
}

describe("TimelinePanel", () => {
    it("lists entries from the API", async () => {
        stubTimelineApi([sampleTimelineEntry({ title: "Staff Engineer", company: "Acme", dateRange: "2024" })]);

        render(<TimelinePanel/>);

        expect(await screen.findByText("Staff Engineer")).toBeInTheDocument();
        expect(screen.getByText("Acme • 2024")).toBeInTheDocument();
    });

    it("shows inline errors and sends nothing when required fields are empty", async () => {
        const user = userEvent.setup();
        const fetchMock = stubTimelineApi([]);
        render(<TimelinePanel/>);
        await screen.findByText("No timeline entries yet.");

        await user.click(screen.getByRole("button", { name: "Add entry" }));
        await user.click(screen.getByRole("button", { name: "Save" }));

        expect(screen.getByLabelText("Company")).toHaveAttribute("aria-invalid", "true");
        expect(screen.getByRole("alert")).toHaveTextContent("Please fix the highlighted fields.");
        expect(requestsTo(fetchMock, "POST", "/api/admin/timeline")).toBe(0);
    });

    it("creates an entry, sends the parsed lists, and shows it in the list", async () => {
        const user = userEvent.setup();
        const fetchMock = stubTimelineApi([sampleTimelineEntry({ sortOrder: 2 })]);
        render(<TimelinePanel/>);
        await screen.findByText("Software Engineer");

        await user.click(screen.getByRole("button", { name: "Add entry" }));
        await fillNewEntry(user);
        await user.click(screen.getByRole("button", { name: "Save" }));

        expect(await screen.findByText("Globex • 2020")).toBeInTheDocument();
        expect(screen.queryByRole("form")).not.toBeInTheDocument();
        expect(sentJson(fetchMock, "POST", "/api/admin/timeline")).toEqual({
            company: "Globex", title: "Engineer", location: "Remote", dateRange: "2020",
            duties: ["Built it", "Ran it"], skills: [], sortOrder: 3,
        });
    });

    it("shows API errors on the form", async () => {
        const user = userEvent.setup();
        stubFetchRoutes({
            "GET /api/timeline": () => jsonResponse([]),
            "POST /api/admin/timeline": () => apiErrorResponse(400, "validation_failed", "The request is not valid", [{ field: "location", message: "Too vague" }]),
        });
        render(<TimelinePanel/>);
        await screen.findByText("No timeline entries yet.");

        await user.click(screen.getByRole("button", { name: "Add entry" }));
        await fillNewEntry(user);
        await user.click(screen.getByRole("button", { name: "Save" }));

        expect(await screen.findByText("Too vague")).toBeInTheDocument();
        expect(screen.getByRole("alert")).toHaveTextContent("The request is not valid");
    });

    it("edits an entry", async () => {
        const user = userEvent.setup();
        const fetchMock = stubTimelineApi([sampleTimelineEntry({ id: 1, title: "Engineer" })]);
        render(<TimelinePanel/>);

        await user.click(await screen.findByRole("button", { name: "Edit Engineer at Acme" }));
        const titleInput = within(screen.getByRole("form")).getByLabelText("Title");
        await user.clear(titleInput);
        await user.type(titleInput, "Lead");
        await user.click(screen.getByRole("button", { name: "Save" }));

        expect(await screen.findByText("Lead")).toBeInTheDocument();
        expect(sentJson(fetchMock, "PUT", "/api/admin/timeline/1")).toMatchObject({ title: "Lead" });
    });

    it("deletes only after confirmation", async () => {
        const user = userEvent.setup();
        const fetchMock = stubTimelineApi([sampleTimelineEntry({ id: 1, title: "Engineer" })]);
        const confirmSpy = vi.spyOn(window, "confirm").mockReturnValueOnce(false).mockReturnValueOnce(true);
        render(<TimelinePanel/>);
        const deleteButton = await screen.findByRole("button", { name: "Delete Engineer at Acme" });

        await user.click(deleteButton);
        expect(requestsTo(fetchMock, "DELETE", "/api/admin/timeline/1")).toBe(0);

        await user.click(deleteButton);
        expect(await screen.findByText("No timeline entries yet.")).toBeInTheDocument();
        expect(confirmSpy).toHaveBeenCalledWith("Delete Engineer at Acme? This cannot be undone.");
    });
});
