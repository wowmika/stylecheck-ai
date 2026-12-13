# StyleCheck AI

[Live Demo](https://stylecheck-ai-sigma.vercel.app) · [GitHub](https://github.com/wowmika/stylecheck-ai) · [Verification evidence](docs/CODEX_EVIDENCE_PACK.md)

A Next.js style coach for single-person outfit photographs. Choose an occasion and a budget, review the six scores, try a checklist, and compare the next shot. The model is instructed to discuss styling, pose and photography only. Scores are subjective. They are never a measure of a person.

## Judge Quick-Start

**Live demo, no signup required.** Open [Try a sample](https://stylecheck-ai-sigma.vercel.app/analyze?sample=1), keep Privacy Mode on, choose an occasion and budget, then select **Analyse my look**. Review the six explanations. Choose **How can I improve my score?** and use **Retake / Upload Improved Photo** to compare a second look. Live scores can rise, fall or stay the same.

**Local mock mode.** Use the commands below from a fresh checkout. The example sets `MOCK_AI_RESPONSES=true` and needs no credentials.

**Local live mode.** In `.env.local`, set `MOCK_AI_RESPONSES=false`, a matching provider key in `OPENAI_API_KEY` and a vision model ID in `OPENAI_MODEL`. For Gemini set `OPENAI_BASE_URL=https://generativelanguage.googleapis.com/v1beta/openai/`. Leave it blank for OpenAI. Restart the server and check the **Live AI** badge. Live checks use provider quota. Supabase is optional for guest analysis.

### Run locally

Use Node 24 and an internet connection for the initial dependency install. Fonts are bundled locally. In PowerShell, from this directory, run

```powershell
npm ci
if (!(Test-Path .env.local)) { Copy-Item .env.example .env.local }
npm run dev
```

Open [localhost:3000](http://localhost:3000) and choose **Try a sample**. The default demo uses a fixed blazer example with an illustrative 86 to 92 progression even if the same photo is submitted twice. It extracts colours locally using Canvas and skips pose detection. No OpenAI key is required. Each submission uses one check. For a private judging run set DEV_BYPASS_LIMITS=true and restart. Keep this flag false on public deployments.

## How live analysis works

Set MOCK_AI_RESPONSES=false and provide OPENAI_API_KEY on the server. OPENAI_MODEL defaults to gpt-4o. The app sends a resized JPEG, measurements, occasion and budget, plus the original analysis and both images for comparisons. The model returns structured fields, checked with Zod. The server calculates the final score and deltas. Category weights are 25% coordination, 20% colour, 15% silhouette, 10% accessories, 15% pose and 15% background/light.

MediaPipe fetches runtime assets from the local /pose-wasm directory and the pose model from Google Storage. If landmarks are unavailable the colour sampler uses an approximate central crop. OpenCV falls back to Canvas K-means. Swatches can include background or other non-clothing pixels. Camera capture depends on the mobile browser.

## Accounts and privacy

Apply supabase/migrations/001_stylecheck.sql, 002_transactional_reports.sql, 003_health.sql and 004_private_access.sql in order on a new Supabase project. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY, and allow the local and deployed /auth/confirm URLs for email links. Open the sign-in email in the requesting browser. Guests use tab storage for wardrobe text. Signing in does not migrate guest pieces.

Privacy Mode starts on. Images stay in React state until replaced or reloaded. Analysis requests send the JPEGs to the server, with store disabled for OpenAI. Provider retention rules can still apply. Saving wardrobe text is a separate explicit action. In live mode a signed-in user who switches privacy off can save photos and reports to their account. Storage uses a private looks bucket and user-specific policies. Validate ownership with two test accounts before accepting personal uploads.

For live Vercel deployments configure Supabase plus a random QUOTA_SECRET and server-only SUPABASE_SERVICE_ROLE_KEY for the anonymous quota RPC. Keep all secrets outside source control. Signed-in accounts use profiles. Guest usage is keyed by a daily hash of the network address. Shared addresses can share limits. Local guest counters use process memory unless durable quotas are configured. Checks count valid requests, including upstream failures. The billing previews never charge or modify tiers.

## Verification

```powershell
npx playwright install chromium
npm run verify:all
```

For installed Google Chrome set $env:PW_CHANNEL='chrome' before running the last command. Playwright launches a local production server on port 3271 in mock mode. The verification script clears integration credentials for child processes and builds a guest-only test bundle. Rebuild with your deployment variables before serving live traffic. To serve the production build independently run npm start.

GET /api/health reports whether Next is running, the selected mode, AI configuration, quota source and Supabase readiness. A 503 indicates a missing live key, a partial database configuration or a failed database check. It does not spend OpenAI credits or verify model access.

The included editorial photo is AI-generated.

See [the ship checklist](docs/SHIP_CHECKLIST.md) for deployment, the billable `npm run verify:live` check and two-account privacy tests.
