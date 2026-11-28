## Context

`main` is the old Next.js site deployed by Vercel's git integration, linked from old resumes. `cloudflare-migration` holds the Cloudflare version. The two branches will not be merged.

## Goals / Non-Goals

**Goals:** pushes to the Cloudflare branch deploy to Cloudflare, pushes to `main` never do, and Vercel never builds the Cloudflare branch.

**Non-Goals:** changing anything on `main`, or moving the Vercel domain.

## Decisions

- **The branch name is written in the workflow twice, guarded by a test.** The push trigger and the deploy job condition both name it. Triggers cannot read workflow variables, so it cannot live in one place, and a unit test checks both name the same branch as `vercel.json`.
- **Vercel is told to skip the branch with `git.deploymentEnabled`.** Vercel reads `vercel.json` from the commit being deployed, so the file only needs to exist on the Cloudflare branch. The alternative, an ignored build step in the Vercel dashboard, lives outside the repo and is easy to forget.
- **Tests parse the files instead of trusting comments.** The workflow is YAML, so the test reads it with a small text check on the two lines rather than adding a YAML dependency.

## Risks / Trade-offs

- Content edits no longer flow between the two sites. Accepted, the Vercel site is frozen on purpose.
- Renaming the branch later means updating the workflow and `vercel.json`. The tests point to both.
