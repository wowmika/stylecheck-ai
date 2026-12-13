# StyleCheck AI | Release checklist

## Production release

[Live Demo](https://stylecheck-ai-sigma.vercel.app) · [GitHub](https://github.com/wowmika/stylecheck-ai)

- [x] Deployed StyleCheck AI to Vercel.
- [x] Verified Supabase readiness and anonymous access denial for `style_analyses` (SQLSTATE `42501`).
- [x] Passed the production smoke test with a live Gemini Vision response validated by Zod.

The project owner recorded the following result from `npm run verify:live -- --url=https://stylecheck-ai-sigma.vercel.app`.

## Live smoke check · 2026-12-13T10:58:30.646Z

| Check | Result |
| --- | --- |
| Health | PASS HTTP 200, AI live, provider generativelanguage.googleapis.com, Supabase ready |
| Supabase | PASS readiness RPC and anonymous SELECT denied (42501) |
| Private sample | PASS HTTP 200, live, Zod validated |
| Overall | PASS |

The Supabase check covers RLS readiness and anonymous denial. Testing isolation between two signed-in accounts and private storage requires the separate manual checks below.

## Reproduce the release

Use PowerShell 7 in the Git repository with Node 24, npm, Git and GitHub CLI. The public launch and billable live request are manual. Keep real images, keys, raw model replies and authentication emails out of the repository and screenshots.

## 1. Verify the checkout and preserve its history

If starting from the ZIP, extract it, open PowerShell in the extracted directory and run these commands once. Skip this block in the existing Git checkout.

```powershell
git clone .\StyleCheck.bundle stylecheck-history
Set-Location .\stylecheck-history
```

```powershell
git status --short
git log --oneline --all
git check-ignore .env.local
git log --all --name-only --pretty=format: | Sort-Object -Unique
npm ci
npx playwright install chromium
npm run verify:all
if ($LASTEXITCODE) { throw 'Stop before shipping' }
```

Check that the original import, failing regression commit and fixes are present. Review all history for personal information, secret files and author email addresses before making it public. Stop on unexpected files or uncommitted changes. Verification forces mock AI and guest mode. Rebuild for live use.

### Public push

The submission repository already exists. Skip repository creation unless publishing a new fork. Choose an unused repository name. This checkout uses main. The following creates a public repository and pushes the existing branch and its ancestors. For an existing origin, inspect it with `git remote -v` and use `git push -u origin main` only if it is the intended repository.

```powershell
gh auth status
# If signed out, run gh auth login first.
$owner = gh api user --jq .login
if (!$owner) { throw 'GitHub login required' }
if (git remote) { throw 'Inspect the existing remote before continuing' }
gh repo create "$owner/stylecheck-ai" --public --source=. --remote=origin --push
git rev-parse HEAD
git ls-remote origin refs/heads/main
gh run list --limit 3
```

Match the hashes. Check the Actions run before promoting. Keep future changes in PRs and retain review links. Do not initialize a new Git history or squash the review cycle.

## 2. Prepare a dedicated Supabase project

Use a fresh staging project for the first pass. For an existing installation, back up first and apply only missing migrations in order. Migration 004 makes the looks bucket private and narrows grants. Confirm that no other application shares these resources. In Supabase SQL Editor, paste the clipboard contents and click Run after **each** command. Stop on any SQL error. These migrations are not intended for repeat execution.

```powershell
Get-Content -Raw supabase/migrations/001_stylecheck.sql | Set-Clipboard
```
```powershell
Get-Content -Raw supabase/migrations/002_transactional_reports.sql | Set-Clipboard
```
```powershell
Get-Content -Raw supabase/migrations/003_health.sql | Set-Clipboard
```
```powershell
Get-Content -Raw supabase/migrations/004_private_access.sql | Set-Clipboard
```

Run the following in SQL Editor. Expect true, false, false, then a private bucket, then enabled RLS on five tables.

```sql
select public.stylecheck_ready(),
  has_table_privilege('anon','public.style_analyses','select'),
  has_table_privilege('authenticated','public.style_analyses','truncate');
select public, file_size_limit from storage.buckets where id='looks';
select relname, relrowsecurity from pg_class where relnamespace='public'::regnamespace
and relname in ('profiles','style_analyses','style_comparisons','wardrobe_items','daily_usage');
```

In Authentication → URL Configuration allow `http://localhost:3000/auth/confirm` and the exact HTTPS deployment origin plus `/auth/confirm`. Use a separate test account in each of two browser profiles.

## 3. Configure local and hosted environments

```powershell
if (!(Test-Path .env.local)) { Copy-Item .env.example .env.local }
notepad .env.local
```

Set each value in the editor and in Vercel's Production environment. Use a separate project and credentials for previews. Never prefix a secret with NEXT_PUBLIC. Generate a random QUOTA_SECRET with the command below and paste from the clipboard directly into the secret fields. Clear the clipboard afterward.

```powershell
[Convert]::ToHexString([Security.Cryptography.RandomNumberGenerator]::GetBytes(32)) | Set-Clipboard
```

| Variable | Live value |
| --- | --- |
| MOCK_AI_RESPONSES | false |
| DEV_BYPASS_LIMITS | false |
| OPENAI_API_KEY | Server-side project key with spending controls |
| OPENAI_MODEL | Vision model ID available to the selected provider |
| OPENAI_BASE_URL | `https://generativelanguage.googleapis.com/v1beta/openai/` for Gemini, blank for OpenAI |
| NEXT_PUBLIC_SUPABASE_URL | Project URL |
| NEXT_PUBLIC_SUPABASE_ANON_KEY | Same project's anon or publishable key |
| SUPABASE_SERVICE_ROLE_KEY | Same project's server-only service role key for guest quotas |
| QUOTA_SECRET | Generated secret above |

In Vercel select Add New → Project, import the GitHub repository, choose Next.js, root `.`, Node 24, install `npm ci`, build `npm run build`. Enter the environment values **before** deploying. Use main for production. Deploy and check build logs. Redeploy after environment changes. Confirm the final host in Supabase redirects. Keep credentials out of preview builds from untrusted PRs.

## 4. Run one live check per target

Use the exact same Supabase project URL and public key locally as the deployment being checked. The smoke script reads these from .env.local. The OpenAI key stays on the target server. Only use an origin without a path, query string or credentials. Each eligible invocation sends the generated editorial sample for one private analysis and can incur a charge and consume quota. Use a clean shell so stale environment variables do not override .env.local.

```powershell
npm run dev
```

In a second PowerShell window at the project root run the local check, then the deployed check when ready.

```powershell
npm run verify:live
$site = (Read-Host 'Paste the HTTPS Vercel origin').TrimEnd('/')
Invoke-RestMethod "$site/api/health"
npm run verify:live -- --url=$site
if ($LASTEXITCODE) { throw 'Do not claim live verification' }
```

Expect live, ready, database quotas, a successful readiness RPC, anonymous SQL permission denial 42501 and HTTP 200 with a validated live report. An empty array, missing key, mock result, inaccessible deployment or guest-only database is insufficient. Paste only the generated Markdown block into the evidence pack. The script does not prove that two signed-in accounts are isolated.

## 5. Manual privacy, ownership and mobile gates

1. In a staging project record baseline counts for analyses, comparisons and objects in looks. Use generated test images. As account A run analysis and comparison with Privacy Mode on. Verify unchanged counts, no image-bearing storage or database requests and no JPEG payloads in server logs. Quota counters can change. Live images go to OpenAI and provider retention rules can apply.
2. With consent, switch Privacy Mode off, save a generated photo, retake and wardrobe item as A. Confirm the report belongs to A and lives in A's folder. Use B's authenticated client to request A's specific row IDs, attempt an insert with A's user_id, and request A's object. Expect zero visible rows, denied inserts and no image. Confirm A still has access. Test with a user session, never an admin key or privileged SQL editor.
3. On Android Chrome and iPhone Safari open the HTTPS site in portrait. Deny or cancel Camera, then use Upload photo. Allow camera and retry with a full outfit. Check the preview, switch, buttons and horizontal scrolling. Verify the palette source and MediaPipe pose status, toggle the skeleton and compare a retake. Try poor connectivity, blocked model access and an unavailable graphics context. Expect pose unavailable or Canvas where appropriate, with analysis still usable. Inspect /pose-wasm assets and the Google model response for 200 and CORS. Repeat on a slower phone and check memory.
4. In a clean profile check hydration on the home page and analyze page. If only an extension-enabled profile adds data-jobaaj-ext, disable that extension for this origin and reload. Keep React warnings enabled.
5. Record device, browser, commit, live URL, CI run and redacted screenshots. Stop release for privacy failures, mislabelled mock results or unexpected cross-account access. Roll back the deployment to the prior verified build and investigate before retrying.
