import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { StoredImage } from "@/shared/contentTypes";
import { apiErrorResponse, jsonResponse, requestsTo, stubFetchRoutes } from "@/test/fetchStub";
import ImagesPanel from "./ImagesPanel";

const storedImage: StoredImage = { key: "uploads/a.png", url: "/media/uploads/a.png", sizeInBytes: 2048, uploadedAt: "2026-01-01T00:00:00.000Z" };

function stubImagesApi(overrides: Parameters<typeof stubFetchRoutes>[0] = {}) {
    let images = [storedImage];
    return stubFetchRoutes({
        "GET /api/admin/images": () => jsonResponse(images),
        "POST /api/admin/images": () => {
            images = [{ ...storedImage, key: "uploads/b.png", url: "/media/uploads/b.png" }, ...images];
            return jsonResponse({ key: "uploads/b.png", url: "/media/uploads/b.png" }, 201);
        },
        "DELETE /api/admin/images/uploads/a.png": () => {
            images = images.filter(image => image.key !== "uploads/a.png");
            return new Response(null, { status: 204 });
        },
        ...overrides,
    });
}

describe("ImagesPanel", () => {
    it("lists images with their URL and size", async () => {
        stubImagesApi();

        render(<ImagesPanel/>);

        expect(await screen.findByText("/media/uploads/a.png")).toBeInTheDocument();
        expect(screen.getByText("2 KB")).toBeInTheDocument();
    });

    it("uploads an image and shows it in the grid", async () => {
        const user = userEvent.setup();
        stubImagesApi();
        render(<ImagesPanel/>);
        await screen.findByText("/media/uploads/a.png");

        await user.upload(screen.getByLabelText("Upload image"), new File(["x"], "b.png", { type: "image/png" }));

        expect(await screen.findByText("/media/uploads/b.png")).toBeInTheDocument();
    });

    it("shows the API message when an upload is rejected", async () => {
        const user = userEvent.setup();
        stubImagesApi({ "POST /api/admin/images": () => apiErrorResponse(413, "image_too_large", "Images must be 5 MB or smaller") });
        render(<ImagesPanel/>);
        await screen.findByText("/media/uploads/a.png");

        await user.upload(screen.getByLabelText("Upload image"), new File(["x"], "big.png", { type: "image/png" }));

        expect(await screen.findByRole("alert")).toHaveTextContent("Images must be 5 MB or smaller");
    });

    it("copies an image URL", async () => {
        const user = userEvent.setup();
        stubImagesApi();
        const writeText = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
        render(<ImagesPanel/>);

        await user.click(await screen.findByRole("button", { name: "Copy URL of uploads/a.png" }));

        expect(writeText).toHaveBeenCalledWith("/media/uploads/a.png");
        expect(screen.getByRole("button", { name: "Copy URL of uploads/a.png" })).toHaveTextContent("Copied");
    });

    it("deletes an image only after confirmation", async () => {
        const user = userEvent.setup();
        const fetchMock = stubImagesApi();
        vi.spyOn(window, "confirm").mockReturnValueOnce(false).mockReturnValueOnce(true);
        render(<ImagesPanel/>);
        const deleteButton = await screen.findByRole("button", { name: "Delete uploads/a.png" });

        await user.click(deleteButton);
        expect(requestsTo(fetchMock, "DELETE", "/api/admin/images/uploads/a.png")).toBe(0);

        await user.click(deleteButton);
        expect(await screen.findByText("No images yet.")).toBeInTheDocument();
    });
});
