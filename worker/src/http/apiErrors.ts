import type { ContentfulStatusCode } from "hono/utils/http-status";
import type { ValidationIssue } from "../../../shared/contentSchemas";
import type { ApiErrorCode } from "../../../shared/contentTypes";

/** An error that maps straight to an HTTP response. Anything else becomes a 500. */
export class ApiError extends Error {
    constructor(
        readonly status: ContentfulStatusCode,
        readonly code: ApiErrorCode,
        message: string,
        readonly details?: ValidationIssue[]
    ) {
        super(message);
        this.name = new.target.name;
    }
}

export class NotFoundError extends ApiError {
    constructor(message = "Not found") {
        super(404, "not_found", message);
    }
}

export class ValidationError extends ApiError {
    constructor(details: ValidationIssue[], message = "The request is not valid") {
        super(400, "validation_failed", message, details);
    }
}

export class SlugTakenError extends ApiError {
    constructor(slug: string) {
        super(409, "slug_taken", `Another project already uses the slug "${slug}"`);
    }
}

export class UnauthorizedError extends ApiError {
    constructor() {
        super(401, "unauthorized", "Sign in through Cloudflare Access to use the admin API");
    }
}

export class AuthNotConfiguredError extends ApiError {
    constructor() {
        super(500, "auth_not_configured", "Admin auth is not configured on the server");
    }
}

export class UnsupportedImageTypeError extends ApiError {
    constructor(contentType: string, allowedTypes: readonly string[]) {
        super(400, "unsupported_image_type", `"${contentType}" is not allowed. Use ${allowedTypes.join(", ")}`);
    }
}

export class ImageTooLargeError extends ApiError {
    constructor(maxSizeInBytes: number) {
        super(413, "image_too_large", `Images must be ${maxSizeInBytes / (1024 * 1024)} MB or smaller`);
    }
}
