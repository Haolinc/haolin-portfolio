import type { z } from "zod";
import { toValidationIssues } from "../../../shared/contentSchemas";
import { ValidationError } from "./apiErrors";

/** Reads a JSON body and validates it, throwing ValidationError for bad JSON or broken rules. */
export async function parseJsonBody<Schema extends z.ZodType>(request: Request, schema: Schema): Promise<z.output<Schema>> {
    let body: unknown;
    try {
        body = await request.json();
    } catch {
        throw new ValidationError([{ field: "", message: "Body must be valid JSON" }]);
    }

    const result = schema.safeParse(body);
    if (!result.success)
        throw new ValidationError(toValidationIssues(result.error));
    return result.data;
}

/** Turns a path segment such as "12" into a positive whole number. */
export function parseIdParam(rawId: string): number {
    const isPositiveWholeNumber = /^[1-9]\d*$/.test(rawId);
    const id = Number(rawId);
    if (!isPositiveWholeNumber || !Number.isSafeInteger(id))
        throw new ValidationError([{ field: "id", message: "Must be a positive whole number" }]);
    return id;
}
