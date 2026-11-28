# Design

## Context

The site is a Next.js 16 static export (`output: "export"`) deployed to GitHub Pages. Content lives in `public/timeline.json` and `public/projects/<slug>.json`, read with `fs` at build time. Project pages are generated from `app/[slug]` with `generateStaticParams`. The "last page edit" date comes from the GitHub commit history of each JSON file, and Vercel Analytics is wired in `layout.tsx`. See proposal.md for why this moves to Cloudflare.

Constraints that shape the design:
- Stay on the Cloudflare free tier (Workers 100k requests a day and 10 ms CPU per request, D1 5 GB and 5M row reads a day, R2 10 GB and free egress, Access free up to 50 users).
- Keep the static export. A static export cannot read request data, so anything dynamic happens in the browser or in the Worker.
- The repo should read as a template, so the structure must be obvious and each layer testable on its own.

## Goals / Non-Goals

**Goals:**
- One deployable unit (one Worker) that serves the site, the API, and images.
- A backend split into small layers (routes, repositories, storage, auth, validation) with unit tests that run against real D1 and R2 simulators.
- Validation rules defined once and shared by the Worker and the admin form.
- A local setup that runs with no Cloudflare account (`wrangler dev` uses local D1 and R2).
- Unit tests for frontend logic and components as well, so the whole template is covered.

**Non-Goals:**
- Server side rendering or SEO pre-rendering of API content.
- Rich text, drafts, revision history, or multi user roles in the admin.
- Image resizing or format conversion (Cloudflare Images is paid).
- Cleaning up images no project references anymore.

## Decisions

### 1. One Worker with static assets, not Pages plus a separate API
The Worker's `assets` setting serves `out/` and the Worker script handles `/api/*` and `/media/*` (`run_worker_first` for those paths). Static asset requests are free and do not count toward the Worker request quota. Requests that match no asset fall through to the Worker, which handles legacy project redirects and otherwise serves `404.html` with status 404. `not_found_handling` stays unset on purpose: when it is set, the assets layer answers unmatched paths itself and the Worker never sees them.
- *Alternative*: Cloudflare Pages with Functions. Cloudflare now steers new projects to Workers static assets, and Pages Functions add a second config style to learn.
- *Alternative*: separate Pages site and API Worker. Two deploys, CORS in production, and no gain.

### 2. Content fetched in the browser
Public pages become client components that call the API on load (owner's choice). Admin edits show up at once and no rebuild pipeline is needed. Public GET responses carry `Cache-Control: public, max-age=60` so repeat visits are cheap; the admin page fetches with `cache: "no-store"` so it always sees fresh data.
- *Alternative*: rebuild on every save, or OpenNext SSR. Both rejected by the owner for cost and complexity.

### 3. Hono for routing
Hono is small, made for Workers, gives typed bindings (`Hono<{ Bindings: Env }>`), and its `app.request()` makes route tests short. Error handling sits in one `onError` handler that maps typed errors to the JSON error shape in the content-api spec.
- *Alternative*: hand written `URLPattern` routing. Fewer dependencies but more code to test and read.

### 4. D1 tables with JSON text columns for lists
Two tables, `timeline_entries` and `projects`. Scalar fields are columns. Lists that are always read and written together with their parent (duties, skills, tech stack, key features, walkthrough steps) are JSON text columns. Projects have an integer `id` primary key and a unique `slug`, so a slug can change without breaking admin references. `created_at` and `updated_at` are ISO strings set by the repository.
- *Alternative*: fully normalized child tables. More joins, more write statements, and no query ever filters on a single duty or feature.

### 5. Plain SQL repositories and wrangler migrations, no ORM
`TimelineRepository` and `ProjectRepository` wrap prepared D1 statements and map rows to domain objects (snake case columns to camel case fields, JSON text to arrays). Schema changes are numbered SQL files in `migrations/`, applied with `wrangler d1 migrations apply`. A unique constraint failure on slug becomes a `SlugTakenError`.
- *Alternative*: Drizzle ORM. Good tool, but it hides the SQL the template is meant to teach and adds a build step for migrations.

### 6. Zod schemas in `shared/`
`shared/contentSchemas.ts` defines the input schemas for timeline entries and projects and exports the inferred types. The Worker parses every admin body with them; the admin form runs the same parse to show errors before sending. API response types live next to them in `shared/contentTypes.ts`, so the site's API client is typed without importing Worker code.

### 7. Images in R2, served by the Worker at `/media/<key>`
Uploads go through `POST /api/admin/images`. The Worker checks type and size, then stores the file under `uploads/<uuid>.<ext>`. Because every key is new, responses can use `Cache-Control: public, max-age=31536000, immutable` plus the R2 ETag for 304 replies. Seeded images keep readable keys under `projects/<project>/`.
- *Alternative*: public `r2.dev` bucket URL. Rate limited and documented as not for production.
- *Alternative*: R2 custom domain. Best for heavy traffic (no Worker request per image) but needs a domain on Cloudflare. The image URL builder reads an optional `MEDIA_BASE_URL` so switching later is a config change.

### 8. Cloudflare Access with in Worker JWT verification
An Access application covers `/admin*` and `/api/admin*`. Access handles login. The Worker still verifies the `Cf-Access-Jwt-Assertion` token (or `CF_Authorization` cookie) with `jose`, checking signature against the team JWKS at `https://<team>.cloudflareaccess.com/cdn-cgi/access/certs`, audience (`ACCESS_AUD`), issuer, and expiry. The verifier takes a key resolver as a parameter so tests sign tokens with a local key pair and never hit the network. `ADMIN_AUTH_DISABLED="true"` in `.dev.vars` turns auth off for local work only; missing config fails closed.
- *Alternative*: password plus session cookie. More code to own and secure, rejected by the owner.

### 9. Project URL `/project?slug=<slug>`
A static export cannot generate pages for projects added after the build, so one client page reads the slug from the query string. It works the same under `next dev` and in production. The Worker fallback redirects old `/<slug>` links with a 301 after checking the slug exists, so shared links keep working.
- *Alternative*: keep `/<slug>` and have the Worker serve the project shell for unknown paths. Prettier, but it needs the Worker in local development and breaks the plain `next dev` loop.

### 10. Local development
`npm run dev` runs `next dev` (port 3000) and `wrangler dev` (port 8787) together. The site reads `NEXT_PUBLIC_API_BASE_URL` (empty in production, so calls are same origin). The Worker allows CORS only for origins listed in `CORS_ALLOWED_ORIGINS`, set in `.dev.vars` and absent in production. `npm run preview` builds the site and runs everything through `wrangler dev`, matching production.

### 11. Tests with Vitest projects
- `worker` project: `@cloudflare/vitest-pool-workers` runs tests inside workerd with simulated D1 and R2 bound from `wrangler.jsonc`. A setup file applies `migrations/` before each test file, and each test starts from empty tables.
- `node` project: pure functions in `scripts/` (seed transform, SQL escaping).
- `web` project: jsdom with Testing Library and `@vitejs/plugin-react` for `lib/` and the React components (home sections, project page, admin forms). Network calls are faked at the API client boundary (`fetch` stubbed per test), so components are tested without a running Worker.
Tests sit next to the code as `*.test.ts` or `*.test.tsx`.

### 12. Code layout
```
worker/src/
  index.ts              entry, wires app and asset fallback
  app.ts                createApp(), mounts routes and error handler
  env.ts                Env bindings type
  http/                 errors, error handler, json helpers, cors
  auth/                 Access token verifier and admin middleware
  repositories/         timeline and project repositories
  storage/              R2 image storage
  routes/               public, admin, media, legacy redirect
shared/                 zod schemas and API types
migrations/             D1 SQL migrations
scripts/                seed generation and image upload
seed/                   source JSON and images
lib/                    site API client and fetch hook
app/admin, app/project  new pages
```

### 13. Deploy with GitHub Actions
`.github/workflows/deploy.yml` on push to `main`: install, lint, test, `next build`, `wrangler d1 migrations apply portfolio --remote`, `wrangler deploy`. It needs `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` secrets.
- *Alternative*: Cloudflare Workers Builds (git integration). Also free, but tests and migrations are easier to see and change in a workflow file.

### 14. Analytics
Vercel Analytics is removed. When `NEXT_PUBLIC_CF_BEACON_TOKEN` is set, the layout adds the free Cloudflare Web Analytics beacon script.

## Risks / Trade-offs

- [Search engines see placeholders instead of content on first load] → Accepted by the owner. A later change can add Worker side HTML injection with `HTMLRewriter` for the project page without touching the API.
- [Every image request counts toward the 100k a day Worker quota] → Immutable caching means each visitor fetches an image once. Moving to an R2 custom domain via `MEDIA_BASE_URL` removes the cost entirely.
- [JSON columns cannot be queried or indexed] → No feature needs that. A migration can split a list into a table if one ever does.
- [Renaming a slug breaks links to the old slug] → The admin form warns when the slug changes. Redirect history is out of scope.
- [Admin locked out if Access is misconfigured] → Fails closed by design; the README lists the exact Access setup and the `wrangler tail` command to see 401 reasons.
- [vitest-pool-workers pins specific Vitest versions] → Versions are pinned in package.json and upgraded together.
- [Deleting an image that a project still uses leaves a broken picture] → The site already falls back to `not_available.png` on image errors.

## Migration Plan

1. Owner creates the D1 database and R2 bucket with wrangler and puts the D1 id in `wrangler.jsonc`.
2. Run `npm run seed:remote` to apply migrations, insert the seed SQL, and upload seed images.
3. Deploy with `wrangler deploy` (or push to `main`) and check the `*.workers.dev` URL.
4. Add the Access application for `/admin*` and `/api/admin*`, set `ACCESS_TEAM_DOMAIN` and `ACCESS_AUD` as Worker variables, and confirm `/admin` asks for login.
5. Point the domain (if any) at the Worker and turn off GitHub Pages.

Rollback: the GitHub Pages workflow and JSON files stay in git history. Reverting the merge commit and re-enabling Pages restores the old site; D1 and R2 data are unaffected.

## Open Questions

- Custom domain or `*.workers.dev`? Either works with this design; a custom domain also unlocks the R2 custom domain option.
