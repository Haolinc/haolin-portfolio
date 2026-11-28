import { Hono } from "hono";
import type { AppEnv } from "../appTypes";
import { NotFoundError } from "../http/apiErrors";
import { ProjectRepository } from "../repositories/projectRepository";
import { TimelineRepository } from "../repositories/timelineRepository";

/** Browsers may reuse public content for a minute. The admin page fetches with no-store instead. */
export const PUBLIC_CONTENT_CACHE_CONTROL = "public, max-age=60";

export const publicRoutes = new Hono<AppEnv>();

publicRoutes.use("*", async (context, next) => {
    await next();
    if (context.res.ok)
        context.header("Cache-Control", PUBLIC_CONTENT_CACHE_CONTROL);
});

publicRoutes.get("/timeline", async context => {
    const entries = await new TimelineRepository(context.env.DB).listEntries();
    return context.json(entries);
});

publicRoutes.get("/projects", async context => {
    const summaries = await new ProjectRepository(context.env.DB).listSummaries();
    return context.json(summaries);
});

publicRoutes.get("/projects/:slug", async context => {
    const slug = context.req.param("slug");
    const project = await new ProjectRepository(context.env.DB).findBySlug(slug);
    if (!project)
        throw new NotFoundError(`No project has the slug "${slug}"`);
    return context.json(project);
});
