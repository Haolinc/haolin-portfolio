# Tasks

## 1. Tooling and project setup

- [x] 1.1 Add `hono`, `zod`, `jose`, `wrangler`, `vitest`, `@cloudflare/vitest-pool-workers`, `tsx`, `@testing-library/react`, `@testing-library/user-event`, `jsdom`, `@vitejs/plugin-react` and remove `@vercel/analytics`; verify `npm install` succeeds
- [x] 1.2 Add `wrangler.jsonc` with assets (`out/`), D1 (`DB`), R2 (`MEDIA_BUCKET`), vars, and `run_worker_first` for `/api/*` and `/media/*`; add `.dev.vars.example`; verify `npx wrangler types` generates the Env type
- [x] 1.3 Add `worker/tsconfig.json`, exclude `worker/` from the root tsconfig, and add `vitest.config.ts` with `worker`, `node`, and `web` (jsdom) projects; verify a placeholder test passes in each project with `npm test`
- [x] 1.4 Add `migrations/0001_create_content_tables.sql` and a test setup that applies migrations; verify a smoke test can insert and read a row in each table
- [x] 1.5 Review group 1 diff, tidy config and names, and verify `npm test` and `npx tsc --noEmit` pass

## 2. Shared schemas and HTTP basics

- [x] 2.1 Add `shared/contentSchemas.ts` (timeline entry and project input schemas) and `shared/contentTypes.ts` (API response types) with tests for required fields, slug rules, URL rules, and sort order; verify tests pass
- [x] 2.2 Add `worker/src/http/` with typed errors (`NotFoundError`, `ValidationError`, `SlugTakenError`, `UnauthorizedError`, image errors), the JSON error handler, a body parser that turns bad JSON and schema failures into `ValidationError`, and a path id parser; test each error mapping, including that 500 hides internal text
- [x] 2.3 Review group 2 diff and improve code and tests

## 3. Repositories

- [x] 3.1 Implement `TimelineRepository` (list, create, update, delete) with row mapping; test ordering, JSON round trips, not found on update and delete, and empty list against simulated D1
- [x] 3.2 Implement `ProjectRepository` (list summaries, find by slug, find by id, create, update, delete, slug exists) with `updatedAt` handling and `SlugTakenError` on duplicates; test summaries leave out long fields, slug rename, duplicate slug on create and update, and `updatedAt` changes on update
- [x] 3.3 Review group 3 diff and improve code and tests

## 4. Image storage

- [x] 4.1 Implement `ImageStorage` over R2 (save with type and size checks and unique key, list, delete, get) and a media URL builder that honors `MEDIA_BASE_URL`; test allowed types, the 5 MB limit, key extension, list shape, and delete of a missing key
- [x] 4.2 Review group 4 diff and improve code and tests

## 5. Admin auth

- [x] 5.1 Implement the Access token verifier with an injectable key resolver and the admin middleware (header or cookie, bypass only on `"true"`, fail closed on missing config); test valid token, missing token, wrong audience, wrong issuer, expired token, cookie fallback, bypass values, and missing config using a locally generated key pair
- [x] 5.2 Review group 5 diff and improve code and tests

## 6. Routes and Worker entry

- [x] 6.1 Add public routes (`/api/timeline`, `/api/projects`, `/api/projects/:slug`) with cache headers; test responses, ordering, 404, and unknown API route through `app.request()`
- [x] 6.2 Add admin routes for timeline, projects, images, and session; test every status code in the content-admin, image-storage, and admin-auth specs, including that rejected requests change nothing
- [x] 6.3 Add the media route with ETag and 304 handling; test 200 headers, 304, and 404
- [x] 6.4 Add CORS for configured dev origins and the Worker entry with the legacy `/<slug>` redirect and asset fallback; test redirect for a known slug, assets 404 passthrough for unknown paths, and CORS allow and deny
- [x] 6.5 Review group 6 diff, check the routes against every spec scenario, and improve code and tests

## 7. Seed and migration of existing content

- [x] 7.1 Move `public/timeline.json`, `public/projects/`, and `public/images/<project>/` to `seed/data/` and `seed/images/`, keeping `not_available.png` and `selfie.png` in `public/`; verify the files are in place with `git status`
- [x] 7.2 Implement `scripts/seed/buildSeedSql.ts` (pure transform with SQL escaping, order mapping, `comapny` mapping, image path rewrite) and a CLI that writes `seed/seed.sql`; test every content-seeding scenario in the node project
- [x] 7.3 Add a test that runs the generated SQL twice against simulated D1 and checks row counts, and `scripts/seed/uploadSeedImages.ts` plus `seed:local` and `seed:remote` npm scripts; verify `npm run seed:local` fills local D1 and R2
- [x] 7.4 Review group 7 diff and improve code and tests

## 8. Public site on the API

- [x] 8.1 Add `lib/apiClient.ts` (typed public and admin calls, error type carrying API error code and details) and `lib/useApiResource.ts`; test URL building, success parsing, error code and details parsing, and the hook's loading, success, and error states
- [x] 8.2 Turn `ProjectSection` and `TimelineSection` into client components with loading and error states, and drop `app/home/fileHelper.ts`; test that each section shows placeholders, data, and an error message, and verify in the browser against `wrangler dev` that the home page matches the old layout
- [x] 8.3 Add `app/project/page.tsx` reading `slug` from the query string, reuse the existing project components, show not found for unknown slugs, switch dates to `updatedAt`, trim `lastEditHelper.ts`, and remove `app/[slug]`; test a known slug, an unknown slug, a missing slug, date formatting, and that the commit date is hidden without a GitHub link, then verify in the browser
- [x] 8.4 Replace Vercel Analytics with the optional Cloudflare Web Analytics beacon; test that the beacon renders only when the token is set, and verify `npm run build` succeeds with and without it
- [x] 8.5 Review group 8 diff and improve code and tests

## 9. Admin page

- [x] 9.1 Add `app/admin/page.tsx` with Timeline, Projects, and Images tabs and the session email in the header; test tab switching and the session email, and verify it loads lists against `wrangler dev` with auth bypass
- [x] 9.2 Add the timeline entry form (create, edit, delete with confirm) using the shared schema for inline errors; test inline validation before sending, the request sent on save, API errors shown on the form, and delete confirmation, then verify in the browser
- [x] 9.3 Add the project form (scalar fields, tech stack, key feature and walkthrough lists, cover and step image upload, slug change warning); test inline validation, list item add and remove, image upload filling the field, the slug change warning, and API errors shown on the form, then verify in the browser
- [x] 9.4 Add the images tab (upload, grid with copy URL, delete with confirm); test upload, copy URL, and delete with confirmation, then verify in the browser
- [x] 9.5 Review group 9 diff and improve code and tests

## 10. Deploy and docs

- [x] 10.1 Replace `.github/workflows/nextjs.yml` with `deploy.yml` (install, lint, test, build, migrate, deploy); verify the YAML with a dry read and that `npx wrangler deploy --dry-run` succeeds locally
- [x] 10.2 Rewrite `README.md` as the template guide (architecture, costs, one time Cloudflare setup including Access, local dev, seeding, deploy, how to adapt it for another site); verify every command in it runs locally
- [x] 10.3 Final review of the whole change against all specs, run `npm test`, `npm run lint`, `npx tsc --noEmit`, `npm run build`, and `openspec validate move-to-cloudflare-with-admin`; fix anything found
