'use client'
import { useState } from "react";
import type { z } from "zod";
import { toValidationIssues } from "@/shared/contentSchemas";
import { ApiRequestError } from "@/lib/apiClient";
import { type FieldErrors, toFieldErrors } from "./formHelpers";

const FIX_FIELDS_MESSAGE = "Please fix the highlighted fields.";

/**
 * Validates a draft with the shared schema before sending, then saves it and turns API errors
 * back into field messages. The same rules run in the browser and in the Worker.
 */
export function useFormSubmission<Schema extends z.ZodType, Saved>(
    schema: Schema,
    save: (input: z.output<Schema>) => Promise<Saved>,
    onSaved: (saved: Saved) => void
) {
    const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
    const [formError, setFormError] = useState<string>();
    const [isSaving, setIsSaving] = useState(false);

    async function submit(draft: unknown): Promise<void> {
        const parsed = schema.safeParse(draft);
        if (!parsed.success) {
            setFieldErrors(toFieldErrors(toValidationIssues(parsed.error)));
            setFormError(FIX_FIELDS_MESSAGE);
            return;
        }

        setFieldErrors({});
        setFormError(undefined);
        setIsSaving(true);
        try {
            const saved = await save(parsed.data);
            onSaved(saved);
        } catch (error) {
            const apiError = error instanceof ApiRequestError ? error : undefined;
            setFieldErrors(toFieldErrors(apiError?.details ?? []));
            setFormError(apiError?.message ?? "Saving failed. Please try again.");
        } finally {
            setIsSaving(false);
        }
    }

    return { submit, fieldErrors, formError, isSaving };
}
