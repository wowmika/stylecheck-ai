# StyleCheck AI | Build with Codex evidence pack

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
| Ship | `990c8b2` documents deployment in `README.md` and adds `src/app/api/health/route.ts` with `supabase/migrations/003_health.sql`. Use Next.js defaults on Vercel and rebuild with the intended public Supabase settings. |
| Automate | `990c8b2` adds `.github/workflows/ci.yml` for pushes and pull requests, `scripts/verify.mjs` and `tests/start-server.ts` for local verification. |

## Codex capability use and fit · 25 points

The audit separated source from ignored build files. Under `.next/offline-test-dependencies/` the substitutes included `openai/index.js`, `@supabase/ssr/index.js`, `@mediapipe/tasks-vision/index.js`, `@techstark/opencv-js/index.js`, `motion/index.js` and `motion/react.js`, with package/type stubs and a test font helper. The build uses installed packages. Fonts in `src/app/layout.tsx` ship locally. `src/lib/ai/demo.ts` remains an explicitly selected fixture.

Review with `git diff 2dc4946..HEAD -- src tests supabase`. Run `npm ci`, `npx playwright install chromium` and `npm run verify:all` from the project root. CI uses no account credentials. Find this evidence commit with `git log -1 -- docs/CODEX_EVIDENCE_PACK.md`.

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

## Working result and engineering craft · 15 points

Windows, Node 24.13.0, npm 11.6.2. Installation added 413 packages. npm flagged ESLint 9.39.5 as unsupported. Plan a separately tested major upgrade. The real SDK test uses controlled HTTP responses including a simulated 503 retry. Playwright runs mock AI and guest storage. The phone project emulates a touch viewport in Chromium. Health checks key presence and database readiness without spending OpenAI credits.

### Release evidence still needed

- Vercel URL and deployed commit — [TO FILL AFTER LIVE DEPLOY]
- Live OpenAI before/after and wardrobe screenshots with consent — [TO FILL AFTER LIVE DEPLOY]
- MediaPipe landmarks, overlay and palette on a real phone — [TO FILL AFTER LIVE DEPLOY]
- Two-account RLS, private bucket, privacy-on no-save and durable quota checks — [TO FILL AFTER LIVE DEPLOY]
- GitHub Actions run and PR review logs — [TO FILL AFTER LIVE DEPLOY]

### Verification transcript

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
