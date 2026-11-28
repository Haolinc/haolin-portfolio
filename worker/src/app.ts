import { Hono } from "hono";
import type { AppEnv } from "./appTypes";
import { corsForConfiguredOrigins } from "./http/cors";
import { respondWithError, respondWithRouteNotFound } from "./http/errorHandling";
import { type AdminRouteOptions, createAdminRoutes } from "./routes/adminRoutes";
import { mediaRoutes } from "./routes/mediaRoutes";
import { publicRoutes } from "./routes/publicRoutes";
import { redirectLegacyProjectOrServeNotFound } from "./routes/siteFallback";

export type AppOptions = AdminRouteOptions;

/**
 * Builds the Worker app:
 *   /api/admin/*  admin API behind Cloudflare Access
 *   /api/*        public read API
 *   /media/*      images from R2
 *   anything else that matched no static file: legacy redirects, then the 404 page
 */
export function createApp(options: AppOptions = {}): Hono<AppEnv> {
    const app = new Hono<AppEnv>();

    app.use("/api/*", corsForConfiguredOrigins);
    app.route("/api/admin", createAdminRoutes(options));
    app.route("/api", publicRoutes);
    app.all("/api/*", respondWithRouteNotFound);
    app.route("/media", mediaRoutes);
    app.all("*", redirectLegacyProjectOrServeNotFound);

    app.onError(respondWithError);
    return app;
}
