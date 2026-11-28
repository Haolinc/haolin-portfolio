# deployment Specification

## Purpose
Defines which branch deploys where, so the original site stays on Vercel from `main` while the Cloudflare version deploys from its own branch.

## Requirements

### Requirement: Cloudflare deploys come from the Cloudflare branch
The GitHub workflow SHALL deploy to Cloudflare only for pushes to the `cloudflare-migration` branch. It SHALL run lint, type checks, tests and a build for every push and pull request, and SHALL NOT deploy for pull requests or pushes to any other branch, including `main`.

#### Scenario: Push to the Cloudflare branch
- **WHEN** a commit is pushed to `cloudflare-migration` and the checks pass
- **THEN** the workflow applies D1 migrations and deploys the Worker

#### Scenario: Push to main
- **WHEN** a commit is pushed to `main`
- **THEN** the workflow does not deploy to Cloudflare

### Requirement: Vercel ignores the Cloudflare branch
The repository SHALL include a `vercel.json` that turns off Vercel deployments for the `cloudflare-migration` branch, so the Vercel site keeps deploying from `main` only.

#### Scenario: Push to the Cloudflare branch with Vercel connected
- **WHEN** a commit is pushed to `cloudflare-migration`
- **THEN** Vercel does not build a deployment for it
