import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { sampleProject, sampleProjectSummary } from "@/test/contentFixtures";
import { apiErrorResponse, jsonResponse, requestsTo, sentJson, stubFetchRoutes } from "@/test/fetchStub";
import ProjectsPanel from "./ProjectsPanel";

const existingProject = sampleProject({ id: 1, slug: "job-tracker", title: "Job Tracker" });

function stubProjectsApi(overrides: Parameters<typeof stubFetchRoutes>[0] = {}) {
    return stubFetchRoutes({
        "GET /api/projects": () => jsonResponse([sampleProjectSummary({ id: 1, slug: "job-tracker", title: "Job Tracker" })]),
        "GET /api/projects/job-tracker": () => jsonResponse(existingProject),
        "PUT /api/admin/projects/1": init => jsonResponse({ ...existingProject, ...JSON.parse(String(init.body)) }),
        "POST /api/admin/projects": init => jsonResponse({ id: 2, updatedAt: "2026-01-01", ...JSON.parse(String(init.body)) }, 201),
        "DELETE /api/admin/projects/1": () => new Response(null, { status: 204 }),
        "POST /api/admin/images": () => jsonResponse({ key: "uploads/new.png", url: "/media/uploads/new.png" }, 201),
        ...overrides,
    });
}

async function openEditForm(user: ReturnType<typeof userEvent.setup>) {
    await user.click(await screen.findByRole("button", { name: "Edit Job Tracker" }));
    return screen.findByRole("form", { name: "Project" });
}

describe("ProjectsPanel", () => {
    it("lists projects with links to their pages", async () => {
        stubProjectsApi();

        render(<ProjectsPanel/>);

        expect(await screen.findByText("Job Tracker")).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "/project?slug=job-tracker" })).toHaveAttribute("href", "/project?slug=job-tracker");
    });

    it("loads the full project into the edit form and saves changes", async () => {
        const user = userEvent.setup();
        const fetchMock = stubProjectsApi();
        render(<ProjectsPanel/>);

        const form = await openEditForm(user);
        expect(within(form).getByLabelText("Overview")).toHaveValue("A longer overview");
        const titleInput = within(form).getByLabelText("Title");
        await user.clear(titleInput);
        await user.type(titleInput, "Job Tracker 2");
        await user.click(within(form).getByRole("button", { name: "Save" }));

        expect(await screen.findByText("Job Tracker")).toBeInTheDocument();
        expect(sentJson(fetchMock, "PUT", "/api/admin/projects/1")).toMatchObject({ title: "Job Tracker 2", slug: "job-tracker" });
    });

    it("warns when the slug of a saved project changes", async () => {
        const user = userEvent.setup();
        stubProjectsApi();
        render(<ProjectsPanel/>);

        const form = await openEditForm(user);
        expect(within(form).queryByRole("status")).not.toBeInTheDocument();
        await user.type(within(form).getByLabelText("Slug"), "-v2");

        expect(within(form).getByRole("status")).toHaveTextContent("Changing the slug breaks links that use job-tracker.");
    });

    it("suggests a slug from the title for a new project", async () => {
        const user = userEvent.setup();
        stubProjectsApi();
        render(<ProjectsPanel/>);
        await screen.findByText("Job Tracker");

        await user.click(screen.getByRole("button", { name: "Add project" }));
        const form = screen.getByRole("form", { name: "Project" });
        await user.type(within(form).getByLabelText("Title"), "Lily Bloom");

        expect(within(form).getByLabelText("Slug")).toHaveValue("lily-bloom");
    });

    it("validates nested key features before sending", async () => {
        const user = userEvent.setup();
        const fetchMock = stubProjectsApi();
        render(<ProjectsPanel/>);

        const form = await openEditForm(user);
        await user.click(within(form).getByRole("button", { name: "Add feature" }));
        await user.click(within(form).getByRole("button", { name: "Save" }));

        expect(within(form).getByLabelText("Feature 2 header")).toHaveAttribute("aria-invalid", "true");
        expect(requestsTo(fetchMock, "PUT", "/api/admin/projects/1")).toBe(0);
    });

    it("adds and removes walkthrough steps", async () => {
        const user = userEvent.setup();
        stubProjectsApi();
        render(<ProjectsPanel/>);

        const form = await openEditForm(user);
        await user.click(within(form).getByRole("button", { name: "Add step" }));
        expect(within(form).getByLabelText("Step 2 header")).toBeInTheDocument();
        await user.click(within(form).getByRole("button", { name: "Remove step 1" }));

        expect(within(form).getByLabelText("Step 1 header")).toHaveValue("");
        expect(within(form).queryByLabelText("Step 2 header")).not.toBeInTheDocument();
    });

    it("fills the cover image field with the uploaded image URL", async () => {
        const user = userEvent.setup();
        const fetchMock = stubProjectsApi();
        render(<ProjectsPanel/>);

        const form = await openEditForm(user);
        await user.upload(within(form).getByLabelText("Upload cover image"), new File(["x"], "new.png", { type: "image/png" }));

        expect(await within(form).findByDisplayValue("/media/uploads/new.png")).toBe(within(form).getByLabelText("Cover image"));
        expect(requestsTo(fetchMock, "POST", "/api/admin/images")).toBe(1);
    });

    it("shows a slug_taken error from the API on the form", async () => {
        const user = userEvent.setup();
        stubProjectsApi({ "PUT /api/admin/projects/1": () => apiErrorResponse(409, "slug_taken", 'Another project already uses the slug "lilybloom"') });
        render(<ProjectsPanel/>);

        const form = await openEditForm(user);
        await user.click(within(form).getByRole("button", { name: "Save" }));

        expect(await within(form).findByRole("alert")).toHaveTextContent('Another project already uses the slug "lilybloom"');
    });

    it("deletes a project after confirmation", async () => {
        const user = userEvent.setup();
        const fetchMock = stubProjectsApi();
        vi.spyOn(window, "confirm").mockReturnValue(true);
        render(<ProjectsPanel/>);

        await user.click(await screen.findByRole("button", { name: "Delete Job Tracker" }));

        expect(requestsTo(fetchMock, "DELETE", "/api/admin/projects/1")).toBe(1);
        expect(requestsTo(fetchMock, "GET", "/api/projects")).toBe(2);
    });
});
