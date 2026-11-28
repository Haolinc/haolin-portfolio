/** Every project page lives on one static page that reads the slug from the query string. */
export function projectPageHref(slug: string): string {
    return `/project?slug=${encodeURIComponent(slug)}`;
}

export const FALLBACK_IMAGE_PATH = "/images/not_available.png";
