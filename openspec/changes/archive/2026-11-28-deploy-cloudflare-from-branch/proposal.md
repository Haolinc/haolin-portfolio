## Why

Old resumes link to the Vercel site, which deploys from `main`. To keep it up, `main` stays on Vercel and the Cloudflare version lives on its own long running branch, `cloudflare-migration`. Today the Cloudflare workflow only deploys `main`, and Vercel builds broken previews of the Cloudflare branch.

## What Changes

- The GitHub workflow deploys to Cloudflare from pushes to `cloudflare-migration` instead of `main`. Tests still run on every push and pull request.
- A `vercel.json` on the Cloudflare branch turns off Vercel deployments for that branch. `main` keeps deploying to Vercel as before.
- Unit tests guard both settings so they cannot drift.
- The README explains the two branch setup.

## Capabilities

### New Capabilities
- `deployment`: which branch deploys where, and how each host ignores the other branch.

### Modified Capabilities

## Impact

- `.github/workflows/deploy.yml`, new `vercel.json`, `scripts/deployConfig.test.ts`, `README.md`.
- No change to the site, the Worker, or `main`.
