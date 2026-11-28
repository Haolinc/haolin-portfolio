import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import ImageWithFallback from "./ImageWithFallback";

const FALLBACK = "/images/not_available.png";

describe("ImageWithFallback", () => {
    it("shows the given image", () => {
        render(<ImageWithFallback src="/media/cover.png" alt="Cover"/>);

        expect(screen.getByAltText("Cover")).toHaveAttribute("src", "/media/cover.png");
    });

    it("swaps to the fallback image when the image fails to load", () => {
        render(<ImageWithFallback src="/media/missing.png" alt="Cover"/>);

        fireEvent.error(screen.getByAltText("Cover"));

        expect(screen.getByAltText("Cover")).toHaveAttribute("src", FALLBACK);
    });

    it("shows the fallback straight away when there is no image", () => {
        render(<ImageWithFallback src="" alt="Cover"/>);

        expect(screen.getByAltText("Cover")).toHaveAttribute("src", FALLBACK);
    });

    it("tries a new src again after an earlier one failed", () => {
        const { rerender } = render(<ImageWithFallback src="/media/broken.png" alt="Cover"/>);
        fireEvent.error(screen.getByAltText("Cover"));

        rerender(<ImageWithFallback src="/media/fixed.png" alt="Cover"/>);

        expect(screen.getByAltText("Cover")).toHaveAttribute("src", "/media/fixed.png");
    });
});
