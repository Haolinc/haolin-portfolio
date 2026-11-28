## 1. Two branch deployment

- [x] 1.1 Change `.github/workflows/deploy.yml` to deploy from `cloudflare-migration` instead of `main`, with unit tests in `scripts/deployConfig.test.ts` that check the push trigger and deploy condition name the same branch
- [x] 1.2 Add `vercel.json` turning off Vercel deployments for `cloudflare-migration`, with a unit test that it names the deploy branch
- [x] 1.3 Update the README deploy section to explain which branch goes where
- [x] 1.4 Review the diff, improve code and tests, and run lint, typecheck and tests
