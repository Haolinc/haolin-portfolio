# Hao Lin Portfolio

A personal portfolio that doubles as a template for running a small website on Cloudflare for free. It has a public site, a small admin page for editing content, and a backend that is fully unit tested.

## How it fits together

```
                      one Cloudflare Worker (wrangler.jsonc)
 browser ──► ┌────────────────────────────────────────────────────────┐
             │ static assets (out/)   free, never runs the Worker      │
             │   /home  /project  /admin  /_next/...                   │
             │                                                         │
             │ Worker script (worker/src)                              │
             │   /api/*         public read API ───────► D1 (text)      │
             │   /api/admin/*   admin API, Cloudflare Access ─► D1, R2  │
             │   /media/*       images ────────────────► R2 (images)    │
             │   /<old-slug>    301 to /project?slug=<old-slug>         │
             └────────────────────────────────────────────────────────┘
```

- **Site**: Next.js static export (`output: "export"`). Pages load their content from the API in the browser, so admin edits show up without a rebuild.
- **API**: a [Hono](https://hono.dev) app in `worker/src`, split into routes, repositories (D1), storage (R2), and auth.
- **Text content**: Cloudflare D1 (SQLite). Schema changes are SQL files in `migrations/`.
- **Images**: Cloudflare R2, served by the Worker at `/media/<key>` with long browser caching.
- **Admin auth**: Cloudflare Access handles login in front of `/admin` and `/api/admin`. The Worker also verifies the Access token itself.
- **Validation**: one set of [Zod](https://zod.dev) schemas in `shared/` used by both the Worker and the admin form.

## What it costs

Everything fits in the Cloudflare free plan.

| Piece | Free allowance | Used for |
| --- | --- | --- |
| Workers static assets | Unlimited requests | HTML, JS, CSS |
| Workers | 100,000 requests a day | API calls and images |
| D1 | 5 GB, 5 million row reads a day | Timeline and projects |
| R2 | 10 GB, no egress fees | Images |
| Access | Up to 50 users | Admin login |
| Web Analytics | Unlimited | Optional visitor stats |

Images go through the Worker, so each first view of an image counts as one Worker request. Browsers cache them afterwards (a year for uploads). If traffic ever gets close to the limit, put the R2 bucket on a custom domain and set `MEDIA_BASE_URL`.

## Project layout

```
app/                 Next.js pages (home, project, admin) and their components
lib/                 API client, data loading hook, small helpers for the site
shared/              Zod schemas and API types shared by the site and the Worker
worker/src/          the Worker: app.ts wires routes, then auth/, http/, repositories/, storage/, routes/
worker/test/         Worker test setup, fixtures, and token helpers
migrations/          D1 SQL migrations
scripts/seed/        turns seed/data and seed/images into D1 rows and R2 objects
seed/                the original JSON content and images
openspec/            specs and the change history (OpenSpec)
```

## Local development

Nothing here needs a Cloudflare account. Wrangler runs D1 and R2 locally.

```powershell
npm install
Copy-Item .dev.vars.example .dev.vars
npm run seed:local
npm run dev
```

- `npm run dev` starts the site on http://localhost:3000 and the Worker on http://localhost:8787. `.dev.vars` turns admin auth off and allows the site to call the Worker across ports.
- Open http://localhost:3000/admin to edit content. You are signed in as `developer@localhost`.
- `npm run preview` builds the static site and serves everything from the Worker on http://localhost:8787, exactly like production.

### Checks

```powershell
npm test
npm run typecheck
npm run lint
```

`npm test` runs three Vitest projects.

- `worker` runs inside the Workers runtime with simulated D1 and R2, covering routes, repositories, storage, auth, and the seed SQL.
- `node` covers the shared schemas and seed scripts.
- `web` runs in jsdom with Testing Library, covering the API client, hooks, and pages including the admin forms.

## One time Cloudflare setup

1. Sign in with `npx wrangler login`.
2. Create the database with `npx wrangler d1 create portfolio` and paste the printed `database_id` into `wrangler.jsonc`.
3. Create the image bucket with `npx wrangler r2 bucket create portfolio-media`.
4. Load the content with `npm run seed:remote`. This applies migrations, inserts the seed SQL, and uploads `seed/images`.
5. Deploy with `npm run deploy`. Wrangler prints the `*.workers.dev` address.
6. Protect the admin with Cloudflare Access.
   1. In the Cloudflare dashboard open Zero Trust, then Access, then Applications, and add a self hosted application.
   2. Add two public hostnames for your site, one with path `admin` and one with path `api/admin`.
   3. Add a policy that allows your email address.
   4. Copy the application's Audience (AUD) tag and your team domain (for example `https://your-team.cloudflareaccess.com`).
   5. Put them in `ACCESS_AUD` and `ACCESS_TEAM_DOMAIN` in `wrangler.jsonc` and deploy again. They are not secrets.
7. Optional, turn on Web Analytics in the dashboard and set the site token as the `CF_BEACON_TOKEN` repository variable.

Path based Access applications are easiest on a custom domain added to your Cloudflare account. Check the current Access docs if you want to stay on `*.workers.dev`.

If the admin shows `auth_not_configured`, step 6.5 is missing. If it shows `unauthorized`, run `npx wrangler tail` while loading the page to see the request.

## Deploying from GitHub

This repository runs two versions of the site from two branches.

| Branch | Hosted on | Why |
| --- | --- | --- |
| `main` | Vercel, through its git integration | The original site, kept up because old resumes link to it |
| `cloudflare-migration` | Cloudflare Workers, through GitHub Actions | This template |

`.github/workflows/deploy.yml` runs lint, type checks, tests, and a build on pushes to `cloudflare-migration` and on pull requests. For pushes to `cloudflare-migration` it then applies D1 migrations and runs `wrangler deploy`. `vercel.json` turns off Vercel builds for that branch, so `main` is the only branch Vercel deploys. `scripts/deployConfig.test.ts` fails if the workflow and `vercel.json` stop naming the branch in its `CLOUDFLARE_DEPLOY_BRANCH`, so rename it in all three at once.

Add these repository secrets first.

- `CLOUDFLARE_API_TOKEN`, created from the "Edit Cloudflare Workers" template with D1 Edit added
- `CLOUDFLARE_ACCOUNT_ID`, shown on the Workers overview page

## Using this as a template for another site

1. Rename the Worker, database, and bucket in `wrangler.jsonc`, and the database and bucket in `scripts/seed/seedSettings.ts`.
2. Set the branch you deploy from in `.github/workflows/deploy.yml` and `CLOUDFLARE_DEPLOY_BRANCH` in `scripts/deployConfig.test.ts`, usually `main`. Delete `vercel.json` and its tests if you do not use Vercel.
3. Describe your content in `shared/contentSchemas.ts` and `shared/contentTypes.ts`.
4. Add a migration in `migrations/` with `npx wrangler d1 migrations create portfolio <name>`.
5. Write a repository in `worker/src/repositories/` and routes in `worker/src/routes/`, copying the timeline ones. Copy their tests too.
6. Add the API calls to `lib/apiClient.ts`, then build pages and an admin panel on top.
7. Replace `seed/` with your own starting content, or delete the seed scripts.

## Useful commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Site on port 3000 and Worker on port 8787 |
| `npm run preview` | Build and serve everything from the Worker |
| `npm test` | All unit tests |
| `npm run seed:local` | Load seed content into local D1 and R2 |
| `npm run seed:remote` | Load seed content into Cloudflare (replaces all content) |
| `npm run db:migrate:local` | Apply new migrations locally |
| `npm run deploy` | Build, migrate, and deploy to Cloudflare |
| `npm run cf-typegen` | Regenerate Workers runtime types after changing `compatibility_date` |
