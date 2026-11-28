import type { Context } from "hono";
import type { ApiErrorBody } from "../../../shared/contentTypes";
import { ApiError, NotFoundError } from "./apiErrors";

export function toErrorBody(error: ApiError): ApiErrorBody {
    const body: ApiErrorBody = { error: { code: error.code, message: error.message } };
    if (error.details)
        body.error.details = error.details;
    return body;
}

/** Turns known errors into their response and hides everything else behind a generic 500. */
export function respondWithError(error: Error, context: Context): Response {
    if (error instanceof ApiError)
        return context.json(toErrorBody(error), error.status);

    console.error("Unhandled error", error);
    const body: ApiErrorBody = { error: { code: "internal_error", message: "Something went wrong" } };
    return context.json(body, 500);
}

export function respondWithRouteNotFound(context: Context): Response {
    return context.json(toErrorBody(new NotFoundError("No API route matches this request")), 404);
}
