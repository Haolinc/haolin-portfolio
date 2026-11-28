import type { Context } from "hono";
import { SLUG_PATTERN } from "../../../shared/contentSchemas";
import type { AppEnv } from "../appTypes";
import { ProjectRepository } from "../repositories/projectRepository";

export function projectPagePath(slug: string): string {
    return `/project?slug=${encodeURIComponent(slug)}`;
}

/** "/job-tracker" or "/job-tracker/" gives "job-tracker"; anything else gives undefined. */
export function legacyProjectSlug(pathname: string): string | undefined {
    const singleSegment = pathname.replace(/^\//, "").replace(/\/$/, "");
    return SLUG_PATTERN.test(singleSegment) ? singleSegment : undefined;
}

/** The static export's 404 page, which the assets binding serves at /404. */
const NOT_FOUND_PAGE_PATH = "/404";

async function serveNotFoundPage(context: Context<AppEnv>): Promise<Response> {
    const notFoundPage = await context.env.ASSETS.fetch(new URL(NOT_FOUND_PAGE_PATH, context.req.url));
    return new Response(notFoundPage.body, { status: 404, headers: notFoundPage.headers });
}

/**
 * Handles requests that matched no static file: old /<slug> project links get a permanent redirect,
 * everything else gets the site's 404 page with status 404.
 */
export async function redirectLegacyProjectOrServeNotFound(context: Context<AppEnv>): Promise<Response> {
    const slug = context.req.method === "GET" ? legacyProjectSlug(new URL(context.req.url).pathname) : undefined;
    if (slug && await new ProjectRepository(context.env.DB).hasSlug(slug))
        return context.redirect(projectPagePath(slug), 301);
    return serveNotFoundPage(context);
}
