import { createApp } from "./app";
import type { Env } from "./env";

const app = createApp();

export default {
    fetch: (request, env, executionContext) => app.fetch(request, env, executionContext),
} satisfies ExportedHandler<Env>;
