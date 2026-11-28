import type { ValidationIssue } from "@/shared/contentSchemas";

/** Validation messages keyed by dotted field path, for example "keyFeatures.0.header". */
export type FieldErrors = Record<string, string>;

export function toFieldErrors(issues: ValidationIssue[]): FieldErrors {
    const fieldErrors: FieldErrors = {};
    for (const issue of issues) {
        if (!(issue.field in fieldErrors))
            fieldErrors[issue.field] = issue.message;
    }
    return fieldErrors;
}

/** The message for a field, or for anything inside it ("duties" also matches "duties.2"). */
export function errorFor(fieldErrors: FieldErrors, field: string): string | undefined {
    if (fieldErrors[field])
        return fieldErrors[field];
    const nestedField = Object.keys(fieldErrors).find(key => key.startsWith(`${field}.`));
    return nestedField ? fieldErrors[nestedField] : undefined;
}

/** One list item per line. Blank lines are dropped so a trailing newline does not add an empty item. */
export function linesToList(text: string): string[] {
    return text.split("\n").map(line => line.trim()).filter(line => line !== "");
}

export function listToLines(list: readonly string[]): string {
    return list.join("\n");
}

/** An empty box means 0. Anything else must be a number, which the schema then checks is whole. */
export function textToSortOrder(text: string): number {
    return text.trim() === "" ? 0 : Number(text);
}
