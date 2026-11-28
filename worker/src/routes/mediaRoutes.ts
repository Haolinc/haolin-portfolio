import { Hono } from "hono";
import type { AppEnv } from "../appTypes";
import { NotFoundError } from "../http/apiErrors";
import { ImageStorage } from "../storage/imageStorage";

const ONE_YEAR_IN_SECONDS = 31_536_000;
const THIRTY_DAYS_IN_SECONDS = 2_592_000;

/**
 * Uploaded keys are never reused, so browsers can keep them forever.
 * Seeded keys (projects/...) could be overwritten by a later seed, so they get 30 days plus ETag checks.
 */
export function cacheControlForImage(key: string): string {
    if (key.startsWith("uploads/"))
        return `public, max-age=${ONE_YEAR_IN_SECONDS}, immutable`;
    return `public, max-age=${THIRTY_DAYS_IN_SECONDS}`;
}

export const mediaRoutes = new Hono<AppEnv>();

mediaRoutes.get("/:key{.+}", async context => {
    const key = context.req.param("key");
    const storage = new ImageStorage(context.env.MEDIA_BUCKET, context.env.MEDIA_BASE_URL);
    const image = await storage.findImage(key, context.req.raw.headers);
    if (!image)
        throw new NotFoundError(`No image has the key "${key}"`);

    const headers = new Headers({ ETag: image.httpEtag, "Cache-Control": cacheControlForImage(key) });
    const browserCopyIsCurrent = !("body" in image);
    if (browserCopyIsCurrent)
        return new Response(null, { status: 304, headers });

    image.writeHttpMetadata(headers);
    return new Response(image.body, { headers });
});
