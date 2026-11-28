import path from "node:path";
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { cloudflareTest, readD1Migrations } from "@cloudflare/vitest-plugin";

const projectRoot = import.meta.dirname;

export default defineConfig({
    test: {
        projects: [
            {
                // Runs inside workerd with simulated D1 and R2 from wrangler.jsonc.
                plugins: [
                    cloudflareTest(async () => ({
                        wrangler: { configPath: "./wrangler.jsonc" },
                        miniflare: {
                            bindings: {
                                TEST_MIGRATIONS: await readD1Migrations(path.join(projectRoot, "migrations")),
                                // Tests decide auth settings per request, never from a local .dev.vars.
                                ADMIN_AUTH_DISABLED: "",
                                CORS_ALLOWED_ORIGINS: "",
                            },
                        },
                    })),
                ],
                test: {
                    name: "worker",
                    include: ["worker/**/*.test.ts"],
                    setupFiles: ["worker/test/applyMigrations.ts"],
                },
            },
            {
                test: {
                    name: "node",
                    environment: "node",
                    include: ["shared/**/*.test.ts", "scripts/**/*.test.ts"],
                },
            },
            {
                plugins: [react()],
                resolve: { alias: { "@": projectRoot } },
                test: {
                    name: "web",
                    environment: "jsdom",
                    include: ["app/**/*.test.{ts,tsx}", "lib/**/*.test.{ts,tsx}"],
                    setupFiles: ["test/setupWebTests.ts"],
                },
            },
        ],
    },
});
