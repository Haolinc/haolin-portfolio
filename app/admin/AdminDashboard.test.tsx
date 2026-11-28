import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { apiErrorResponse, jsonResponse, stubFetchRoutes } from "@/test/fetchStub";
import AdminDashboard from "./AdminDashboard";

function stubDashboardApi(sessionResponse = () => jsonResponse({ email: "owner@example.com" })) {
    return stubFetchRoutes({
        "GET /api/admin/session": sessionResponse,
        "GET /api/timeline": () => jsonResponse([]),
        "GET /api/projects": () => jsonResponse([]),
        "GET /api/admin/images": () => jsonResponse([]),
    });
}

describe("AdminDashboard", () => {
    it("shows who is signed in", async () => {
        stubDashboardApi();

        render(<AdminDashboard/>);

        expect(await screen.findByText("Signed in as owner@example.com")).toBeInTheDocument();
    });

    it("shows the API message when the session is not valid", async () => {
        stubDashboardApi(() => apiErrorResponse(401, "unauthorized", "Sign in through Cloudflare Access to use the admin API"));

        render(<AdminDashboard/>);

        expect(await screen.findByText("Sign in through Cloudflare Access to use the admin API")).toBeInTheDocument();
    });

    it("starts on the timeline tab and switches between tabs", async () => {
        const user = userEvent.setup();
        stubDashboardApi();
        render(<AdminDashboard/>);

        expect(screen.getByRole("tab", { name: "Timeline" })).toHaveAttribute("aria-selected", "true");
        expect(await screen.findByRole("heading", { name: "Timeline" })).toBeInTheDocument();

        await user.click(screen.getByRole("tab", { name: "Projects" }));
        expect(await screen.findByRole("heading", { name: "Projects" })).toBeInTheDocument();
        expect(screen.getByRole("tab", { name: "Projects" })).toHaveAttribute("aria-selected", "true");

        await user.click(screen.getByRole("tab", { name: "Images" }));
        expect(await screen.findByRole("heading", { name: "Images" })).toBeInTheDocument();
    });
});
