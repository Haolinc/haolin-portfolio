import { Hono } from "hono";
import type { ApiErrorBody } from "../../../shared/contentTypes";
import { describe, expect, it, vi } from "vitest";
import {
    AuthNotConfiguredError,
    ImageTooLargeError,
    NotFoundError,
    SlugTakenError,
    UnauthorizedError,
    UnsupportedImageTypeError,
    ValidationError,
} from "./apiErrors";
import { respondWithError, respondWithRouteNotFound } from "./errorHandling";

function appThatThrows(error: Error): Hono {
    const app = new Hono();
    app.get("/boom", () => { throw error; });
    app.notFound(respondWithRouteNotFound);
    app.onError(respondWithError);
    return app;
}

async function responseFor(error: Error) {
    const response = await appThatThrows(error).request("/boom");
    return { status: response.status, body: await response.json() as ApiErrorBody };
}

describe("respondWithError", () => {
    it.each([
        [new NotFoundError(), 404, "not_found"],
        [new SlugTakenError("demo"), 409, "slug_taken"],
        [new UnauthorizedError(), 401, "unauthorized"],
        [new AuthNotConfiguredError(), 500, "auth_not_configured"],
        [new UnsupportedImageTypeError("application/pdf", ["image/png"]), 400, "unsupported_image_type"],
        [new ImageTooLargeError(5 * 1024 * 1024), 413, "image_too_large"],
    ])("maps %o to status %i with code %s", async (error, expectedStatus, expectedCode) => {
        const { status, body } = await responseFor(error);

        expect(status).toBe(expectedStatus);
        expect(body.error.code).toBe(expectedCode);
        expect(body.error.message).toBe(error.message);
        expect(body.error.details).toBeUndefined();
    });

    it("includes validation details", async () => {
        const details = [{ field: "title", message: "Required" }];

        const { status, body } = await responseFor(new ValidationError(details));

        expect(status).toBe(400);
        expect(body).toEqual({ error: { code: "validation_failed", message: "The request is not valid", details } });
    });

    it("hides the text of unexpected errors behind a generic 500", async () => {
        vi.spyOn(console, "error").mockImplementation(() => {});

        const { status, body } = await responseFor(new Error("D1_ERROR: secret table detail"));

        expect(status).toBe(500);
        expect(body).toEqual({ error: { code: "internal_error", message: "Something went wrong" } });
    });

    it("states the size limit in megabytes", () => {
        expect(new ImageTooLargeError(5 * 1024 * 1024).message).toBe("Images must be 5 MB or smaller");
    });
});

describe("respondWithRouteNotFound", () => {
    it("answers unknown routes with a JSON 404", async () => {
        const response = await appThatThrows(new Error()).request("/nowhere");

        expect(response.status).toBe(404);
        expect((await response.json() as ApiErrorBody).error.code).toBe("not_found");
    });
});
