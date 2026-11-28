import path from "node:path";

const CONTENT_TYPES_BY_EXTENSION: Readonly<Record<string, string>> = {
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".gif": "image/gif",
    ".webp": "image/webp",
};

/** The image content type for a file name, or undefined when it is not an image the site serves. */
export function contentTypeForFile(fileName: string): string | undefined {
    return CONTENT_TYPES_BY_EXTENSION[path.extname(fileName).toLowerCase()];
}

/** "projects\\job-tracker\\cover.png" on Windows and "projects/job-tracker/cover.png" elsewhere both give the same key. */
export function seedImageKey(pathInsideImagesDirectory: string): string {
    return pathInsideImagesDirectory.split(path.sep).join("/").replaceAll("\\", "/");
}
