# To-Do List App

A small to-do list that runs in the browser, with an automated pipeline: every change is tested in a real browser, and code that reaches `main` is deployed to AWS S3 and smoke-tested on the live site.

## Live links

- **GitHub Pages:** https://ramla-ali.github.io/todo-app/
- **AWS S3 (static website hosting):** http://ramla-todo-app.s3-website.eu-west-2.amazonaws.com (HTTP only, see [Known limitations](#known-limitations))

## What it does

- Add, tick off and delete tasks
- Tasks are saved in the browser's `localStorage`, so they survive a refresh
- A counter shows how many tasks are done ("2 of 5 done")
- Dark mode, remembered between visits
- Confetti and a random affirmation when every task is done

Plain HTML, CSS and JavaScript, with no framework, no build step and no backend.

## How it's built and deployed

```
pull request ──► Playwright tests ──► merge to main ──► deploy to S3 ──► live smoke test
```

- **Tests:** 8 end-to-end [Playwright](https://playwright.dev/) tests (`tests/todo.spec.js`) run the app in a real Chromium browser. They cover adding, deleting and ticking tasks, ignoring empty input, the counter, saving across a reload, dark mode, and the "All done" celebration.
- **CI:** a GitHub Actions workflow (`.github/workflows/playwright.yml`) runs the tests on every pull request and every push to `main`. If a test fails, the HTML report is uploaded as an artifact.
- **Deploy:** runs only after the tests pass, and only on a push to `main`, never from a pull request. It syncs just `index.html`, `style.css` and `script.js` to the S3 bucket.
- **Smoke test:** after deploying, the workflow fetches the live site (with retries) and fails if the page doesn't contain "To-Do List".
- **Branch protection:** a GitHub ruleset (`protect-main`) on `main` requires a pull request and a passing test check before merging, blocks force pushes and deletions, and has an empty bypass list, so the rules apply to me too.
- **Runbook:** [`docs/RUNBOOK.md`](docs/RUNBOOK.md) covers checking a deploy, rolling back, fixing failed runs, and where backups live.

## Security

- **Least-privilege IAM user:** the deploy user can only list one bucket and upload or delete files in it. It has no other AWS access. See the policy: [`docs/iam-deploy-policy.json`](docs/iam-deploy-policy.json).
- **Encrypted secrets:** the AWS access keys are stored as encrypted GitHub Actions secrets, never in the code.
- **Read-only workflow token:** the workflow sets `permissions: contents: read`, so its GitHub token can't push code or change the repo.

## How I worked with Claude Code

I built the original app while learning to code, then used Claude Code as a pair programmer to add automated tests, fix a bug test-first, and build the CI/CD pipeline to AWS. The repo's `CLAUDE.md` sets the rules: explain each change before making it, ask before changing app behaviour, and write tests for every change. I reviewed every change before approving it.

- **The confetti bug was fixed test-first.** Confetti played when the page loaded with every task already done, not only when the user finished the list. I asked Claude Code to write a test that reproduced the bug before fixing it. The test failed (`Expected 0 confetti, received 80`), then Claude Code made the fix and the test passed. I confirmed the root cause in `updateCounter()` and decided the affirmation should stay visible on reload. Both steps are separate commits in the history.
- **Claude Code flagged a false-pass risk, and I verified it.** The app removes confetti after 5 seconds. A retrying check like `toHaveCount(0)` keeps trying for up to 5 seconds by default, so it could outlast the clean-up and pass even with the bug still there. While writing the test, Claude Code changed it to count the confetti once, so it can only pass if no confetti was created. I checked that reasoning against the clean-up code in `script.js` before approving.

The full record of what I asked, what the AI did and how I checked it is in [`docs/AI-LOG.md`](docs/AI-LOG.md).

## Known limitations

- The S3 site is served over plain HTTP. S3 website hosting doesn't support HTTPS on its own.
- The deploy uses long-lived AWS access keys rather than short-lived credentials.
- The smoke test only checks that the page contains "To-Do List", so it would still pass if the old version were being served.
- Tests run in Chromium only.
- Tasks live in one browser's `localStorage`, so there are no accounts and no syncing between devices.

## Next improvements

- Use GitHub OIDC to get short-lived AWS credentials instead of stored access keys
- Serve the S3 site over HTTPS with CloudFront
- Make the smoke test check that the *new* version is live (e.g. by matching the commit)
- Add uptime alerts for the live site
- Add automated accessibility tests

## Run it locally

Open `index.html` in a browser, or run the tests:

```sh
npm install
npx playwright install chromium   # first time only
npm test
```
