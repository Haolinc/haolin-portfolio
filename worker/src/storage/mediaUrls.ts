export const MEDIA_ROUTE_PREFIX = "/media/";

/**
 * Public URL for a stored image. Served by the Worker at /media/<key> unless a base URL
 * (for example an R2 custom domain) is configured.
 */
export function buildMediaUrl(key: string, mediaBaseUrl?: string): string {
    const encodedKey = key.split("/").map(encodeURIComponent).join("/");
    if (!mediaBaseUrl)
        return `${MEDIA_ROUTE_PREFIX}${encodedKey}`;
    return `${mediaBaseUrl.replace(/\/+$/, "")}/${encodedKey}`;
}
