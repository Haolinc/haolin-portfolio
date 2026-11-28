import { Hono } from "hono";
import { projectInputSchema, timelineEntryInputSchema } from "../../../shared/contentSchemas";
import type { AdminSession } from "../../../shared/contentTypes";
import type { AppEnv } from "../appTypes";
import type { SigningKeyResolver } from "../auth/accessToken";
import { requireAdmin } from "../auth/requireAdmin";
import { ValidationError } from "../http/apiErrors";
import { parseIdParam, parseJsonBody } from "../http/requestParsing";
import { ProjectRepository } from "../repositories/projectRepository";
import { TimelineRepository } from "../repositories/timelineRepository";
import { ImageStorage } from "../storage/imageStorage";

export interface AdminRouteOptions {
    /** Overrides where token signing keys come from. Tests pass a local key set. */
    signingKeysForTeam?: (teamDomain: string) => SigningKeyResolver;
}

export function createAdminRoutes({ signingKeysForTeam }: AdminRouteOptions = {}): Hono<AppEnv> {
    const adminRoutes = new Hono<AppEnv>();

    adminRoutes.use("*", requireAdmin(signingKeysForTeam));
    adminRoutes.use("*", async (context, next) => {
        await next();
        context.header("Cache-Control", "no-store");
    });

    adminRoutes.get("/session", context => {
        const session: AdminSession = { email: context.get("adminEmail") };
        return context.json(session);
    });

    adminRoutes.post("/timeline", async context => {
        const input = await parseJsonBody(context.req.raw, timelineEntryInputSchema);
        const created = await new TimelineRepository(context.env.DB).createEntry(input);
        return context.json(created, 201);
    });

    adminRoutes.put("/timeline/:id", async context => {
        const id = parseIdParam(context.req.param("id"));
        const input = await parseJsonBody(context.req.raw, timelineEntryInputSchema);
        const updated = await new TimelineRepository(context.env.DB).updateEntry(id, input);
        return context.json(updated);
    });

    adminRoutes.delete("/timeline/:id", async context => {
        const id = parseIdParam(context.req.param("id"));
        await new TimelineRepository(context.env.DB).deleteEntry(id);
        return context.body(null, 204);
    });

    adminRoutes.post("/projects", async context => {
        const input = await parseJsonBody(context.req.raw, projectInputSchema);
        const created = await new ProjectRepository(context.env.DB).createProject(input);
        return context.json(created, 201);
    });

    adminRoutes.put("/projects/:id", async context => {
        const id = parseIdParam(context.req.param("id"));
        const input = await parseJsonBody(context.req.raw, projectInputSchema);
        const updated = await new ProjectRepository(context.env.DB).updateProject(id, input);
        return context.json(updated);
    });

    adminRoutes.delete("/projects/:id", async context => {
        const id = parseIdParam(context.req.param("id"));
        await new ProjectRepository(context.env.DB).deleteProject(id);
        return context.body(null, 204);
    });

    adminRoutes.get("/images", async context => {
        const images = await imageStorageFor(context.env).listImages();
        return context.json(images);
    });

    adminRoutes.post("/images", async context => {
        const file = await readUploadedFile(context.req.raw);
        const uploaded = await imageStorageFor(context.env).saveUpload(file);
        return context.json(uploaded, 201);
    });

    adminRoutes.delete("/images/:key{.+}", async context => {
        await imageStorageFor(context.env).deleteImage(context.req.param("key"));
        return context.body(null, 204);
    });

    return adminRoutes;
}

function imageStorageFor(env: AppEnv["Bindings"]): ImageStorage {
    return new ImageStorage(env.MEDIA_BUCKET, env.MEDIA_BASE_URL);
}

function missingFileError(): ValidationError {
    return new ValidationError([{ field: "file", message: "Attach one image in a field named file" }]);
}

async function readUploadedFile(request: Request): Promise<File> {
    let formData: FormData;
    try {
        formData = await request.formData();
    } catch {
        throw missingFileError();
    }
    const file = formData.get("file");
    if (!(file instanceof File))
        throw missingFileError();
    return file;
}
