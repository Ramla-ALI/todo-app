# Runbook

What to do when deploying, checking, rolling back or fixing the to-do app.

**Quick reference**

| Thing | Where |
|---|---|
| Workflow file | `.github/workflows/playwright.yml` |
| Pipeline runs | GitHub repo → **Actions** tab → "Playwright tests" |
| S3 site | http://ramla-todo-app.s3-website.eu-west-2.amazonaws.com |
| GitHub Pages site | https://ramla-ali.github.io/todo-app/ |
| S3 bucket | `ramla-todo-app` (region `eu-west-2`, versioning on) |
| Secrets | `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` |
| Variables | `S3_BUCKET`, `SITE_URL` |
| Where secrets and variables are set | GitHub repo → **Settings → Secrets and variables → Actions** |
| Deploy user's permissions | [`iam-deploy-policy.json`](iam-deploy-policy.json) |

---

## 1. How a deploy happens

You never deploy by hand. Merging to `main` does it.

1. Push a branch and open a pull request. The `test` job runs the Playwright tests.
2. The `protect-main` ruleset blocks the merge until the test check passes. Nobody can bypass it.
3. Merge the pull request. This pushes to `main`, which starts the workflow again.
4. The `test` job runs the tests again on `main`.
5. If they pass, the `deploy` job starts:
   1. **Configure AWS credentials:** logs in to AWS with the two secrets.
   2. **Upload site to S3:** copies `index.html`, `style.css` and `script.js` to the bucket named in `S3_BUCKET`. Nothing else is uploaded, and nothing else in the bucket is touched.
   3. **Smoke test the live site:** downloads the page at `SITE_URL` (trying up to 3 more times if it fails) and checks that it contains the text "To-Do List".
6. Separately, GitHub Pages publishes the same files from `main` (root folder). This shows up as its own "pages build and deployment" run on the Actions tab.

## 2. How to check a deploy worked

1. Go to the **Actions** tab and open the newest "Playwright tests" run on `main`.
2. Check that both jobs, `test` and `deploy`, have a green tick.
3. Open the `deploy` job, expand "Smoke test the live site", and look for:
   `Smoke test passed: ... is serving the app`
4. Check that the "pages build and deployment" run for the same commit is also green.
5. **Look at the site yourself.** Open the S3 site, do a hard refresh (Cmd+Shift+R on Mac, Ctrl+Shift+R on Windows), and check that your change is there. Do the same for the GitHub Pages site.

> Why step 5 matters: the smoke test only checks that the page contains "To-Do List". An old version also contains that text, so the smoke test can't prove the *new* version is live.

## 3. How to roll back

### Option A (preferred): revert the pull request

This puts `main` back to how it was and lets the normal pipeline redeploy it, so the S3 site and GitHub Pages both go back.

1. On GitHub, open the merged pull request that caused the problem.
2. Click **Revert** near the bottom. GitHub creates a new branch and opens a pull request that undoes the change.
3. Wait for the tests to pass on that pull request. The ruleset requires this, even for a revert.
4. Merge it.
5. Follow [section 2](#2-how-to-check-a-deploy-worked) to check that both sites are back to the old version.

### Option B (fast, temporary): restore files from S3 versioning

Use this only if the S3 site needs fixing *right now* and you can't wait for the pipeline. It only fixes the S3 site, not GitHub Pages.

> **Warning:** the next deploy from `main` overwrites whatever you restore here. Always follow up with Option A.

> **Note:** you need to be signed in to the AWS console as yourself. The deploy user's policy can only list the bucket and upload or delete files, so it can't see or restore old versions.

1. Sign in to the AWS console and go to **S3 → `ramla-todo-app`**.
2. Turn on the **Show versions** switch above the file list.
3. For each file that needs rolling back (`index.html`, `style.css`, `script.js`):
   - **If the file was changed:** tick the newest version (the bad one) and click **Delete**. The version below it becomes the current one again. This permanently deletes the bad version from S3, but it's still in Git history.
   - **If the file was deleted:** you'll see a **Delete marker** at the top. Tick the delete marker and delete it. The file comes back.
4. Turn **Show versions** off and check that the files look right.
5. Open the S3 site with a hard refresh and check it.
6. Now do Option A so that `main` matches what's live.

## 4. If tests fail in CI

The workflow saves a Playwright report whenever tests fail.

1. Open the failed run on the **Actions** tab.
2. Open the `test` job and find the red test name and error message in the "Run tests" step. Often that's enough.
3. For more detail, go back to the run's summary page and scroll to **Artifacts**.
4. Download **`playwright-report`**. It's only created when tests fail, and it's kept for 14 days.
5. Unzip it, then open it from the repo folder:
   ```sh
   npx playwright show-report path/to/unzipped-folder
   ```
6. Click the failed test to see the error. In CI, a failed test is tried once more, and that retry saves a **trace**: a step-by-step recording with a screenshot at each step. Open it from the test's page to see exactly where it went wrong.
7. Reproduce it locally:
   ```sh
   npm test          # run all tests
   npm run test:ui   # Playwright's visual runner, good for stepping through
   ```
8. Fix the problem, commit, and push to the same branch. The pull request re-runs the tests automatically.

> If a test fails in CI but passes locally, it may be timing-related. Check whether it passed on the retry. A test that sometimes fails is still a problem to fix, not to ignore.

## 5. If the deploy or smoke test fails

The site files may or may not have been uploaded, depending on which step failed. First find which step has the red cross in the `deploy` job, then use the table.

1. Open the failed run, then the `deploy` job, and find the red step.
2. Read the error message and match it below:

| Failed step | Error looks like | Likely cause | Fix |
|---|---|---|---|
| Configure AWS credentials | Credentials could not be loaded | A secret is missing or empty | Re-add both secrets (step 3) |
| Upload site to S3 | `InvalidAccessKeyId` or `SignatureDoesNotMatch` | Access key was deleted, deactivated or replaced, or a secret was pasted wrong | Make a new access key (step 4) |
| Upload site to S3 | `NoSuchBucket` or `Invalid bucket name` | `S3_BUCKET` variable is wrong or empty | Set it to `ramla-todo-app` (step 3) |
| Upload site to S3 | `AccessDenied` | The IAM policy is missing a permission, or doesn't match the bucket name | Compare the user's policy in AWS with [`iam-deploy-policy.json`](iam-deploy-policy.json). The sync needs `s3:ListBucket`, `s3:PutObject` and `s3:DeleteObject` |
| Smoke test the live site | `Could not resolve host` or `returned error: 404` / `403` | `SITE_URL` is wrong, or the bucket's static website hosting or public read access was changed | Check `SITE_URL` (step 3) and the bucket's **Properties → Static website hosting** and **Permissions** in AWS |
| Smoke test the live site | `Smoke test failed: ... does not contain "To-Do List"` | The page loaded, but it isn't the app, or the "To-Do List" text was changed in `index.html` | Open `SITE_URL` in a browser and see what it serves |

3. **To check or change secrets and variables:** GitHub repo → **Settings → Secrets and variables → Actions**.
   - The **Secrets** tab has `AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY`. You can't view a secret's value, only replace it.
   - The **Variables** tab has `S3_BUCKET` and `SITE_URL`. You can view and edit these.
4. **To make a new access key:** in the AWS console, go to **IAM → Users →** the deploy user **→ Security credentials → Create access key**. Put both values into the GitHub secrets, then deactivate and delete the old key.
5. **To re-run after fixing:** open the failed run and click **Re-run jobs → Re-run failed jobs**. You don't need a new commit.
6. Follow [section 2](#2-how-to-check-a-deploy-worked) to check it worked.

> If the upload succeeded but the smoke test failed, the new files are already in S3. Check the site before deciding whether to roll back.

## 6. Where backups live

| What | Backed up in | How to get it back |
|---|---|---|
| Code, tests, docs and workflow | **Git history** on GitHub (and in any local clone) | Revert the pull request ([section 3, Option A](#option-a-preferred-revert-the-pull-request)), or look at any old version on GitHub |
| Live site files in S3 | **S3 versioning** on `ramla-todo-app`. Every upload and delete keeps the old version. | [Section 3, Option B](#option-b-fast-temporary-restore-files-from-s3-versioning) |
| GitHub Pages site | Built from `main`, so it's covered by **Git history** | Revert the pull request |
| Users' tasks | **Not backed up.** They live only in each person's browser (`localStorage`). | Can't be recovered by us |
| GitHub secrets | **Not backed up.** You can't read them back. | Make a new AWS access key ([section 5, step 4](#5-if-the-deploy-or-smoke-test-fails)) |
