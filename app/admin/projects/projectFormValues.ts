import type { ProjectDraft } from "@/shared/contentSchemas";
import type { Project } from "@/shared/contentTypes";
import { linesToList, listToLines, textToSortOrder } from "../formHelpers";

export interface KeyFeatureValues {
    header: string;
    body: string;
}

export interface WalkthroughStepValues {
    header: string;
    subheader: string;
    description: string;
    imagePath: string;
    keyTermsText: string;
}

/** What the project form edits. Simple lists are one item per line. */
export interface ProjectFormValues {
    slug: string;
    title: string;
    subtitle: string;
    description: string;
    overview: string;
    liveUrl: string;
    githubUrl: string;
    coverImage: string;
    techStackText: string;
    keyFeatures: KeyFeatureValues[];
    walkthrough: WalkthroughStepValues[];
    inDevelopment: boolean;
    sortOrderText: string;
}

export function emptyKeyFeature(): KeyFeatureValues {
    return { header: "", body: "" };
}

export function emptyWalkthroughStep(): WalkthroughStepValues {
    return { header: "", subheader: "", description: "", imagePath: "", keyTermsText: "" };
}

export function emptyProjectFormValues(nextSortOrder: number): ProjectFormValues {
    return {
        slug: "",
        title: "",
        subtitle: "",
        description: "",
        overview: "",
        liveUrl: "",
        githubUrl: "",
        coverImage: "",
        techStackText: "",
        keyFeatures: [],
        walkthrough: [],
        inDevelopment: false,
        sortOrderText: String(nextSortOrder),
    };
}

export function projectToFormValues(project: Project): ProjectFormValues {
    return {
        slug: project.slug,
        title: project.title,
        subtitle: project.subtitle,
        description: project.description,
        overview: project.overview,
        liveUrl: project.liveUrl ?? "",
        githubUrl: project.githubUrl ?? "",
        coverImage: project.coverImage,
        techStackText: listToLines(project.techStack),
        keyFeatures: project.keyFeatures.map(feature => ({ ...feature })),
        walkthrough: project.walkthrough.map(step => ({
            header: step.header,
            subheader: step.subheader,
            description: step.description,
            imagePath: step.imagePath,
            keyTermsText: listToLines(step.keyTerms),
        })),
        inDevelopment: project.inDevelopment,
        sortOrderText: String(project.sortOrder),
    };
}

export function formValuesToProjectDraft(values: ProjectFormValues): ProjectDraft {
    return {
        slug: values.slug,
        title: values.title,
        subtitle: values.subtitle,
        description: values.description,
        overview: values.overview,
        liveUrl: values.liveUrl,
        githubUrl: values.githubUrl,
        coverImage: values.coverImage,
        techStack: linesToList(values.techStackText),
        keyFeatures: values.keyFeatures,
        walkthrough: values.walkthrough.map(({ keyTermsText, ...step }) => ({ ...step, keyTerms: linesToList(keyTermsText) })),
        inDevelopment: values.inDevelopment,
        sortOrder: textToSortOrder(values.sortOrderText),
    };
}

/** Turns a title into a slug suggestion, for example "Job Tracker 2" gives "job-tracker-2". */
export function suggestSlug(title: string): string {
    return title
        .toLowerCase()
        .normalize("NFKD")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
}
