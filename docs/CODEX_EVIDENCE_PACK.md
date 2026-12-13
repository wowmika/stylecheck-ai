# StyleCheck AI | Build with Codex evidence pack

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

The Supabase check covers RLS readiness and anonymous denial. Testing isolation between two signed-in accounts and private storage requires the [manual release checks](SHIP_CHECKLIST.md).

## Problem and originality · 10 points

Someone preparing for an interview may have one outfit, a phone and ₹500. A single style rating leaves them guessing what to change. StyleCheck explains six styling and presentation scores, gives a budgeted checklist and compares a retake for the same occasion. Users can see which scores rose, fell or stayed level.

Browser measurements provide approximate angles and a palette from a clothing region. Vision interprets the photos alongside these signals. Server code computes the weighted total and category differences. These are subjective coaching cues. The app excludes attractiveness, skin tone, facial features and body type. Lighting, framing and background can skew measurements. The demo's 86 → 92 is a fixed teaching example.

## Lifecycle coverage and depth · 30 points

| Stage | Evidence and decisions |
| --- | --- |
| Understand | Audited 49 files at `2dc4946`. Traced `src/components/Studio.tsx` through `src/lib/ai/api.ts`, `src/lib/ai/vision.ts` and `src/lib/supabase/save.ts`. Found silent demo selection and local verification substitutes. |
| Plan | `edefa86` established privacy, styling boundaries, mode selection, validation and verification in `AGENTS.md` and `.env.example`. |
| Implement | `4d0cbc3` added explicit mode reporting, validated output, pose geometry and palette provenance. See `src/lib/ai/mode.ts`, `src/lib/ai/schemas.ts`, `src/lib/cv/poseDetection.ts`, `src/lib/cv/colorAnalysis.ts` and `supabase/migrations/002_transactional_reports.sql`. |
| Test | `tests/unit/style.test.ts` and `tests/unit/integrations.test.ts` cover scoring, context, fallback, OpenCV and controlled SDK responses. `tests/e2e/journey.spec.ts` covers a guest retake, invalid input and health on two viewports. See transcript below. |
| Review | Local review checked opt-in saves, per-user policies in `supabase/migrations/001_stylecheck.sql`, server-side scoring and failure signalling. Storage and database writes are separate. A lost reply can leave an orphan if the cleanup lookup also fails. |
| Debug | Vitest 5 rejected Node 20 declarations. Switched to Node 24 types. The real WASM test initially reported Canvas with 13 of 14 passing. `84aee99` isolates the CommonJS Promise in `src/lib/cv/opencv.ts`, fixes font imports and locks dependencies. A focused rerun passed, then all 14 unit tests passed. |
| Ship | `990c8b2` documents deployment in `README.md` and adds `src/app/api/health/route.ts` with `supabase/migrations/003_health.sql`. Vercel deployment and the production smoke check passed on 13 December 2026. |
| Automate | `990c8b2` adds `.github/workflows/ci.yml` for pushes and pull requests, `scripts/verify.mjs` and `tests/start-server.ts` for local verification. |

### Stage 5 · Review

The starting point was `645aee7`. Review covered all four SQL migrations including the follow-up, the browser and server image paths, both vision requests, text-only wardrobe advice, and the dependency tree. The original mode badges and Privacy Mode default were already present. No private upload or image log was observed. The test in `bbc6f0c` captured 11 failures before applying fixes, including a persistence client initialized twice before early return, seven unsafe text samples accepted, and three endpoint error suites failing at timeout mapping.

### Stage 6 · Debug

| Finding before | Change and verification after | Commit and exact files |
| --- | --- | --- |
| Persistence initialized before checking privacy. The switch could change mid-request and retakes inherited opt-out. | Require explicit live consent before touching the client. Start retakes private, lock inputs during requests and discard stale sessions. The private/mock guard test observes zero client calls. | `ccd0138` `src/lib/supabase/save.ts`, `03b0a43` `src/components/Analyze.tsx`, `src/components/Studio.tsx` |
| Client already re-encoded JPEGs. No 12MP EXIF regression existed. The server trusted Content-Length before reading JSON. | Lowered the image ceiling from 1.75M to 1.5M characters and enforced 3.8M bytes on both sides. Generated 3000×4000 JPEG with GPS and device tags became 960×1280 without EXIF. Request under 1.55 MB, comparison under 3.8 MB. | `03b0a43` `src/lib/cv/imagePrivacy.ts`, `tests/e2e/journey.spec.ts`, `ccd0138` `src/lib/ai/api.ts`, `src/lib/request.ts` |
| Prompt restrictions alone allowed unsafe prose in otherwise valid reports. | Normalized text validation covers nested report, comparison and wardrobe strings. Seven negative examples now rejected. Keyword checks can miss paraphrases or reject neutral wording. | `ccd0138` `src/lib/ai/schemas.ts`, `src/lib/ai/vision.ts`, `tests/unit/review.test.ts` |
| Timeouts fell through to generic errors. No browser deadline. | Explicit timeout 504, provider 429 mapped to busy 503, malformed model JSON 502 and missing key 503 tested for all three routes. SDK logging off, client deadline 85s. Local quota exhaustion remains 429. | `ccd0138` `src/lib/ai/api.ts`, `src/lib/ai/vision.ts`, `src/lib/request.ts` |
| External WASM delivery, retained detector, stale operations and no camera fallback instructions. | Same-origin WASM, CPU delegate, abort on replacement/unmount, detector close, canvas release and upload guidance. Clean Chromium camera input and cancellation tests on two viewports. | `03b0a43` `scripts/pose-assets.mjs`, `src/lib/cv/poseDetection.ts`, `src/components/PhotoInput.tsx`, `src/app/globals.css` |
| Existing bucket conflicts could preserve public visibility. Default table grants could exceed required operations. Mock requests could consume database quotas. | Restrictive owner policies complement earlier RLS, private bucket enforced, grants narrowed, mock mode skips DB auth and quotas. SQL reviewed statically. Guest tests pass. | `ccd0138` `supabase/migrations/004_private_access.sql`, `src/lib/ai/mode.ts`, `src/lib/supabase/middleware.ts` |
| ESLint 9 unsupported, three older plugins incompatible with v10, Playwright colour warnings. | Fresh lock, ESLint 10.17.0, Next, TypeScript and hooks rules plus Oxlint React/import/accessibility checks. Fixed six accessibility warnings and cleanup dependency warning. No warning suppression for hydration. | `03b0a43` `eslint.config.mjs`, `package.json`, `package-lock.json`, `scripts/verify.mjs`, `src/components/Results.tsx`, `src/app/wardrobe/page.tsx` |
| No live gate. | `npm run verify:live -- --url=http://127.0.0.1:3279` against the isolated mock build reported HTTP 200, AI mock, Supabase guest, SKIP for photo and database, exit 1 as designed. Six controlled verifier cases passed. | `8dd96de` `scripts/verify-live.mjs`, `tests/unit/live.test.mjs` |

The submitted browser trace showed an extra `data-jobaaj-ext` attribute. Extension injection is the likely cause. The clean Chromium camera test reported no browser errors. Recheck the original browser without extensions.

**Earlier local review scope.** SQL was reviewed statically during this pass. The production check above subsequently confirmed readiness and anonymous denial. The anonymous test requires a successful public RPC followed by SQLSTATE 42501 for a zero-row SELECT. This verifies denial even on an empty table. It cannot establish authenticated cross-account isolation. Confirm the same project is configured on both targets, then run the two-account checks in [SHIP_CHECKLIST.md](SHIP_CHECKLIST.md). Physical device checks for camera permissions, model downloads and browser compatibility remain separate. No real photo or API charge was used for this pass.


## Codex capability use and fit · 25 points

The audit separated source from ignored build files. Under `.next/offline-test-dependencies/` the substitutes included `openai/index.js`, `@supabase/ssr/index.js`, `@mediapipe/tasks-vision/index.js`, `@techstark/opencv-js/index.js`, `motion/index.js` and `motion/react.js`, with package/type stubs and a test font helper. The build uses installed packages. Fonts in `src/app/layout.tsx` ship locally. `src/lib/ai/demo.ts` remains an explicitly selected fixture.

Review with `git diff 2dc4946..HEAD -- src tests supabase`. Run `npm ci`, `npx playwright install chromium` and `npm run verify:all` from the project root. CI uses no account credentials. Find this evidence commit with `git log -1 -- docs/CODEX_EVIDENCE_PACK.md`.

### Provider choice and cost discipline · `6beb6cb`

StyleCheck uses one Chat Completions client in `src/lib/ai/vision.ts` for analysis, comparisons and wardrobe suggestions. A blank `OPENAI_BASE_URL` keeps OpenAI's strict schema and `store:false`. A custom base URL selects JSON object mode. The prompt supplies the output contract and omits OpenAI-specific storage and image-detail flags from the request. Both paths validate the response with the same Zod schemas. Invalid results fail without switching providers or returning sample scores.

This lets a team use an available provider allowance without buying OpenAI credits. The provider must accept bearer authentication, Chat Completions, JSON object responses and image data URLs for vision. Custom prompts carry additional schema tokens. Check the selected model's pricing, quota and retention terms before sending photos. No free quota or cross-provider equivalence is assumed.

Set `MOCK_AI_RESPONSES=false`, `OPENAI_BASE_URL`, the matching provider's `OPENAI_API_KEY` and `OPENAI_MODEL` together on the server. Use a trusted endpoint only. For example, the Gemini-compatible base is `https://generativelanguage.googleapis.com/v1beta/openai/`. Restart or redeploy. Check `/api/health` for the expected `providerHost` before running `npm run verify:live`. For hosted tests, pass the StyleCheck origin to `--url`. The verifier never needs to contact the model provider directly. Full smoke success still requires the separate Supabase access check.

Controlled verification covered the default and custom SDK requests, invalid JSON contracts and hostname redaction using a synthetic URL with credentials, a path and a query. Those initial checks used controlled responses. The later Gemini run is recorded below.

At `6beb6cb`, `npm run verify:all` exited 0. Lint, typecheck and Next.js production build passed. Vitest passed 31/31 in 3.77s. Playwright passed 8/8 in 24.8s across desktop and phone emulation in mock mode.

## Model and reasoning effort discipline · 20 points

The session identifies Codex as GPT-6 family. Exact effort settings and per-stage switches were unavailable. The effort column records guidance for repeat runs. The separate live vision default is `gpt-4o`.

| Task | Coding model | Recommended effort | Rationale |
| --- | --- | --- | --- |
| Understand | Codex | Medium | Trace actual dependency usage |
| Plan | Codex | High | Separate guest, private and persisted flows |
| Implement | Codex | High | Align image inputs, schemas and transactions |
| Test | Codex | Medium | Exercise repeatable cases |
| Review | Codex | High | Check consent, quotas and ownership across layers |
| Debug | Codex | High | Isolate SDK, WASM and build failures |
| Ship | Codex | Medium | Check configuration and readiness |
| Automate | Codex | Medium | Align local and hosted gates |
| Evidence transcription | Codex | Low | Copy observed output verbatim |
| Stages 5 and 6 audit pass | Codex (GPT-6 family) | High requested, actual setting unavailable | Reproduce faults, inspect privacy boundaries, replay provider failures and review RLS |
| Live verifier | Codex (GPT-6 family) | High recommended, actual setting unavailable | Ensure false positives and leaked diagnostics fail tests |

## Working result and engineering craft · 15 points

Windows, Node 24.13.0, npm 11.6.2. Installation added 413 packages. npm flagged ESLint 9.39.5 as unsupported. This historical warning was resolved in the review pass. The real SDK test uses controlled HTTP responses including a simulated 503 retry. Playwright runs mock AI and guest storage. The phone project emulates a touch viewport in Chromium. Health checks key presence and database readiness without spending OpenAI credits.

### Earlier local Gemini check (guest mode)

The project owner ran `npm run verify:live` in PowerShell and supplied the following output after the credential guard (`c5c05f3`) and validation changes (`2a65e52`). The local suite at that point passed lint, typecheck, production build, 37 unit tests and 8 browser tests.

#### Live smoke check · 2026-12-13T08:48:37.342Z

| Check | Result |
| --- | --- |
| Health | PASS HTTP 200, AI live, provider generativelanguage.googleapis.com, Supabase guest |
| Supabase | SKIP |
| Private sample | PASS HTTP 200, live, Zod validated |
| Overall | INCOMPLETE |

The generated sample passed live image analysis through `/api/analyze`. Guest mode skipped the database access check required by `scripts/verify-live.mjs`. This run did not exercise live comparison, wardrobe suggestions, database isolation or deployment.

### Additional evidence to collect

- Vercel URL and deployed commit — [TO FILL AFTER LIVE DEPLOY]
- Live provider before/after and wardrobe screenshots with consent — [TO FILL AFTER LIVE DEPLOY]
- MediaPipe landmarks, overlay and palette on a real phone — [TO FILL AFTER LIVE DEPLOY]
- Two-account RLS, private bucket, privacy-on no-save and durable quota checks — [TO FILL AFTER LIVE DEPLOY]
- GitHub Actions run and PR review logs — [TO FILL AFTER LIVE DEPLOY]

### Review pass verification transcript

At commit `8dd96de` the full command exited 0. Compared with the original 14 unit and 6 browser cases, 31 unit and 8 browser cases passed. No warning was emitted. The earlier output is retained for comparison.

```text
npm run verify:all

> stylecheck-ai@1.0.0 verify:all
> node scripts/verify.mjs


> stylecheck-ai@1.0.0 lint
> eslint src tests scripts --max-warnings 0 && oxlint --react-plugin --jsx-a11y-plugin --import-plugin --deny-warnings src tests


> stylecheck-ai@1.0.0 typecheck
> tsc --noEmit


> stylecheck-ai@1.0.0 test:unit
> vitest run tests/unit


 RUN  v5.0.3 C:/Users/itsmy/.codex/.chatgpt-projects/g-p-6ac34d32631481919aea6af3860121b5/stylecheck-ai


 Test Files  4 passed (4)
      Tests  31 passed (31)
   Start at  13:19:48
   Duration  3.60s (import 55%, tests 33%, transform 11%, worker 1%)


> stylecheck-ai@1.0.0 prebuild
> node scripts/pose-assets.mjs


> stylecheck-ai@1.0.0 build
> next build --webpack

Γû▓ Next.js 16.3.8 (webpack)
- Environments: .env.local
Γ£ô Running next.config.mjs took 100ms
- Experiments (use with caution):
  ┬╖ cpus: 2

  Creating an optimized production build ...
Γ£ô Compiled successfully in 8.6s
  Running TypeScript ...
  Finished TypeScript in 9.7s ...
  Collecting page data using 2 workers ...
  Generating static pages using 2 workers (0/5) ...
  Generating static pages using 2 workers (1/5)
  Generating static pages using 2 workers (2/5)
  Generating static pages using 2 workers (3/5)
Γ£ô Generating static pages using 2 workers (5/5) in 160ms
  Finalizing page optimization ...
  Collecting build traces ...

Route (app)
Γöî ╞Æ /
Γö£ ╞Æ /_not-found
Γö£ ╞Æ /analyze
Γö£ ╞Æ /api/analyze
Γö£ ╞Æ /api/compare
Γö£ ╞Æ /api/health
Γö£ ╞Æ /api/wardrobe/suggest
Γö£ ╞Æ /auth/confirm
Γö£ ╞Æ /compare
Γö£ ╞Æ /pricing
Γö£ ╞Æ /results
Γöö ╞Æ /wardrobe


╞Æ Proxy (Middleware)

╞Æ  (Dynamic)  server-rendered on demand


> stylecheck-ai@1.0.0 test:e2e
> playwright test

Γû▓ Next.js 16.3.8
- Local:         http://127.0.0.1:3271
- Network:       http://127.0.0.1:3271
Γ£ô Ready in 1494ms
Γ£ô Running next.config.mjs took 115ms

Running 8 tests using 1 worker

  ok 1 [desktop] ΓÇ║ tests\e2e\journey.spec.ts:4:1 ΓÇ║ private check, coaching, comparison and wardrobe (3.8s)
  ok 2 [desktop] ΓÇ║ tests\e2e\journey.spec.ts:33:1 ΓÇ║ invalid photo request is rejected (41ms)
  ok 3 [desktop] ΓÇ║ tests\e2e\journey.spec.ts:38:1 ΓÇ║ health reports the isolated guest test mode without secrets (19ms)
  ok 4 [desktop] ΓÇ║ tests\e2e\journey.spec.ts:47:1 ΓÇ║ 12MP camera input strips device and GPS metadata and stays inside the viewport (2.5s)
  ok 5 [phone] ΓÇ║ tests\e2e\journey.spec.ts:4:1 ΓÇ║ private check, coaching, comparison and wardrobe (3.1s)
  ok 6 [phone] ΓÇ║ tests\e2e\journey.spec.ts:33:1 ΓÇ║ invalid photo request is rejected (30ms)
  ok 7 [phone] ΓÇ║ tests\e2e\journey.spec.ts:38:1 ΓÇ║ health reports the isolated guest test mode without secrets (18ms)
  ok 8 [phone] ΓÇ║ tests\e2e\journey.spec.ts:47:1 ΓÇ║ 12MP camera input strips device and GPS metadata and stays inside the viewport (1.6s)

  8 passed (22.7s)
Verified lint, typecheck, unit, build and E2E in mock mode.
```

### Original verification transcript

The local run exited 0. Lint, typecheck and the Next.js production build succeeded. All 14 unit tests and all 6 browser tests passed. Console colour warnings are retained below. Trailing spaces were trimmed.

```text
npm run verify:all

> stylecheck-ai@1.0.0 verify:all
> node scripts/verify.mjs


> stylecheck-ai@1.0.0 lint
> eslint src tests


> stylecheck-ai@1.0.0 typecheck
> tsc --noEmit


> stylecheck-ai@1.0.0 test:unit
> vitest run tests/unit


 RUN  v5.0.3 C:/Users/itsmy/.codex/.chatgpt-projects/g-p-6ac34d32631481919aea6af3860121b5/stylecheck-ai


 Test Files  2 passed (2)
      Tests  14 passed (14)
   Start at  12:59:53
   Duration  4.03s (tests 45%, import 41%, transform 13%, worker 1%)


> stylecheck-ai@1.0.0 build
> next build --webpack

Γû▓ Next.js 16.3.8 (webpack)
Γ£ô Running next.config.mjs took 82ms
- Experiments (use with caution):
  ┬╖ cpus: 2

  Creating an optimized production build ...
Γ£ô Compiled successfully in 28.1s
  Running TypeScript ...
  Finished TypeScript in 11.8s ...
  Collecting page data using 2 workers ...
  Generating static pages using 2 workers (0/5) ...
  Generating static pages using 2 workers (1/5)
  Generating static pages using 2 workers (2/5)
  Generating static pages using 2 workers (3/5)
Γ£ô Generating static pages using 2 workers (5/5) in 675ms
  Finalizing page optimization ...
  Collecting build traces ...

Route (app)
Γöî ╞Æ /
Γö£ ╞Æ /_not-found
Γö£ ╞Æ /analyze
Γö£ ╞Æ /api/analyze
Γö£ ╞Æ /api/compare
Γö£ ╞Æ /api/health
Γö£ ╞Æ /api/wardrobe/suggest
Γö£ ╞Æ /auth/confirm
Γö£ ╞Æ /compare
Γö£ ╞Æ /pricing
Γö£ ╞Æ /results
Γöö ╞Æ /wardrobe


╞Æ Proxy (Middleware)

╞Æ  (Dynamic)  server-rendered on demand


> stylecheck-ai@1.0.0 test:e2e
> playwright test

Γû▓ Next.js 16.3.8
- Local:         http://127.0.0.1:3271
- Network:       http://127.0.0.1:3271
Γ£ô Ready in 942ms
Γ£ô Running next.config.mjs took 71ms

Running 6 tests using 1 worker

(node:25852) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
  ok 1 [desktop] ΓÇ║ tests\e2e\journey.spec.ts:3:1 ΓÇ║ private check, coaching, comparison and wardrobe (3.9s)
  ok 2 [desktop] ΓÇ║ tests\e2e\journey.spec.ts:30:1 ΓÇ║ invalid photo request is rejected (63ms)
  ok 3 [desktop] ΓÇ║ tests\e2e\journey.spec.ts:35:1 ΓÇ║ health reports the isolated guest test mode without secrets (15ms)
(node:19016) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
  ok 4 [phone] ΓÇ║ tests\e2e\journey.spec.ts:3:1 ΓÇ║ private check, coaching, comparison and wardrobe (2.6s)
  ok 5 [phone] ΓÇ║ tests\e2e\journey.spec.ts:30:1 ΓÇ║ invalid photo request is rejected (31ms)
  ok 6 [phone] ΓÇ║ tests\e2e\journey.spec.ts:35:1 ΓÇ║ health reports the isolated guest test mode without secrets (16ms)

  6 passed (14.6s)
Verified lint, typecheck, unit, build and E2E in mock mode.
```
