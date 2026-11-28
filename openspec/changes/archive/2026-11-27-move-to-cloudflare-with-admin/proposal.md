# Proposal

## Why

Every content change on the portfolio today means editing a JSON file in `public/`, committing it, and waiting for a GitHub Pages build. Moving hosting and content to Cloudflare (Workers, D1, R2, Access) gives a small admin page for timeline and projects, keeps the whole site on the free tier, and turns this repo into a template for building any cheap website the same way.

## What Changes

- Host the site on a single Cloudflare Worker. The Next.js static export is served as Worker static assets (free and unlimited), and the same Worker answers `/api/*` and `/media/*`.
- Store timeline entries and projects in a D1 database instead of `public/timeline.json` and `public/projects/*.json`.
- Store project images in an R2 bucket, served from `/media/<key>`, instead of `public/images/<project>/`.
- Add a public read API for the timeline, the project list, and a single project.
- Add an admin page at `/admin` to create, edit, and delete timeline entries and projects, and to upload, list, and delete images.
- Protect `/admin` and `/api/admin/*` with Cloudflare Access, and have the Worker verify the Access token on every admin request.
- Public pages load their content from the API in the browser, so admin edits show up without a rebuild.
- **BREAKING** Project pages move from `/<slug>` to `/project?slug=<slug>`. Old `/<slug>` links get a permanent redirect when the slug exists.
- **BREAKING** "Last page edit" now comes from the project's last save time in D1 instead of the GitHub commit history of its JSON file. "Last github commit" for the project's own repo stays.
- Add a one-time seed that turns the existing JSON files and images into D1 rows and R2 objects. The JSON and images move to a `seed/` folder so they are no longer deployed as public files.
- Replace the GitHub Pages workflow with one that runs tests, applies D1 migrations, and deploys the Worker.
- Replace Vercel Analytics, which does not work off Vercel, with optional Cloudflare Web Analytics.
- Add unit tests for the backend (repositories, image storage, auth, routes, validation, seed transform) and the frontend (API client, data loading hook, home and project page sections, admin forms).

## Capabilities

### New Capabilities

- `content-api`: public read endpoints for timeline entries, the project list, and a single project, including ordering and not found behavior.
- `content-admin`: create, update, and delete of timeline entries and projects, with input validation and error responses.
- `image-storage`: upload, list, delete, and serve images, with type and size limits.
- `admin-auth`: how admin endpoints are protected by Cloudflare Access and what happens when the token is missing or invalid.
- `public-site`: how the public home and project pages get their content, the project URL format, and legacy URL redirects.
- `content-seeding`: turning the existing JSON content and images into database rows and stored images.

### Modified Capabilities

None. The project has no specs yet.

## Impact

- **New code**: `worker/` (Hono app, repositories, storage, auth), `shared/` (validation schemas and types used by the Worker and the site), `migrations/` (D1 SQL), `scripts/` and `seed/` (seed tooling and source data), `app/admin/` and `app/project/` pages, `lib/` API client.
- **Changed code**: home page sections and project page fetch from the API, `app/[slug]` is removed, `lastEditHelper.ts` keeps only the repo commit lookup, `layout.tsx` drops Vercel Analytics.
- **Removed**: `public/timeline.json`, `public/projects/`, `public/images/<project>/` (moved to `seed/`), `.github/workflows/nextjs.yml`.
- **New dependencies**: `hono`, `zod`, `jose` at runtime; `wrangler`, `vitest`, `@cloudflare/vitest-pool-workers`, `tsx`, `@testing-library/react`, `@testing-library/user-event`, `jsdom`, `@vitejs/plugin-react` for development.
- **Cloudflare setup the owner does once**: create the D1 database and R2 bucket, add an Access application for `/admin*` and `/api/admin*`, add `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` to GitHub secrets.
- **Cost**: all on the Cloudflare free tier (Workers 100k requests a day, D1 5 GB, R2 10 GB with no egress fees, Access free for up to 50 users).
