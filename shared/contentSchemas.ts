// Validation rules for content the admin sends. Shared by the Worker (to reject bad input)
// and the admin page (to show errors before sending).
import { z } from "zod";

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const WEB_URL_PROTOCOL = /^https?$/;
const ABSOLUTE_WEB_URL = /^https?:\/\//;

const requiredText = z.string().trim().min(1, "Required");

const optionalText = z.string().trim().default("");

const textList = z.array(requiredText).default([]);

const sortOrder = z.number().int("Must be a whole number").default(0);

// Empty strings from form fields mean "no link".
const optionalWebUrl = z.preprocess(
    value => (value === "" || value === null ? undefined : value),
    z.url({ protocol: WEB_URL_PROTOCOL, error: "Must be an http or https URL" }).optional()
);

// An image is either a site path such as /media/uploads/a.png or a full URL. Empty means none.
const imageReference = z
    .string()
    .trim()
    .refine(
        value => value === "" || value.startsWith("/") || ABSOLUTE_WEB_URL.test(value),
        "Must be a path starting with / or an http or https URL"
    )
    .default("");

export const timelineEntryInputSchema = z.object({
    company: requiredText,
    title: requiredText,
    location: requiredText,
    dateRange: requiredText,
    duties: textList,
    skills: textList,
    sortOrder,
});

export const keyFeatureSchema = z.object({
    header: requiredText,
    body: requiredText,
});

export const walkthroughStepSchema = z.object({
    header: requiredText,
    subheader: optionalText,
    description: requiredText,
    imagePath: imageReference,
    keyTerms: textList,
});

export const projectInputSchema = z.object({
    slug: z.string().trim().regex(SLUG_PATTERN, "Use lowercase letters, numbers, and single hyphens"),
    title: requiredText,
    subtitle: requiredText,
    description: requiredText,
    overview: optionalText,
    liveUrl: optionalWebUrl,
    githubUrl: optionalWebUrl,
    coverImage: imageReference,
    techStack: textList,
    keyFeatures: z.array(keyFeatureSchema).default([]),
    walkthrough: z.array(walkthroughStepSchema).default([]),
    inDevelopment: z.boolean().default(false),
    sortOrder,
});

/** What the admin form edits, before defaults are filled in. */
export type TimelineEntryDraft = z.input<typeof timelineEntryInputSchema>;
export type ProjectDraft = z.input<typeof projectInputSchema>;

/** What the Worker stores, after validation and defaults. */
export type TimelineEntryInput = z.output<typeof timelineEntryInputSchema>;
export type ProjectInput = z.output<typeof projectInputSchema>;
export type KeyFeature = z.output<typeof keyFeatureSchema>;
export type WalkthroughStep = z.output<typeof walkthroughStepSchema>;

export interface ValidationIssue {
    /** Dotted path to the field, for example "keyFeatures.0.header". Empty for the whole body. */
    field: string;
    message: string;
}

export function toValidationIssues(error: z.ZodError): ValidationIssue[] {
    return error.issues.map(issue => ({
        field: issue.path.map(String).join("."),
        message: issue.message,
    }));
}
