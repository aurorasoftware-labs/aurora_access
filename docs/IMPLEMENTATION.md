# Current implementation report

This is the authoritative status of Aurora Access; it supersedes earlier foundation reports.

## Repository and deployment

Repository: aurorasoftware-labs/aurora_access. Branch: codex/aurora-access. Current draft PR: https://github.com/aurorasoftware-labs/aurora_access/pull/3 (earlier PRs were merged externally). Existing Cloudflare Pages project aurora-access is linked to this repository. The aurora-access-api Worker, API service bindings, state namespace and media queue/consumer are deployed. Firebase project asl-aurora-access has a STANDARD Firestore database in asia-south1 and deployed prototype ownership/validation rules. Auth provider configuration deployment reported success.

No production merge of this follow-up batch has been performed by the assistant. Branch previews are public. API credentials are not present in source or the deployed Worker's secret list as last inspected.

## Implemented functionality

- Guest dashboard, public feature/about/help/privacy/terms/accessibility/FAQ/how-it-works pages, service status, optional onboarding, classroom and guided demonstration.
- Vision: file/drop/paste/mobile camera inputs, description modes and questions, capability-selected provider request path, shared text output controls. Live AI success is blocked by missing secrets.
- Reader: local PDF/DOCX/TXT/Markdown extraction; DOCX heading markers; English OCR for scanned PDF pages and image files; section selection; voice/speed/pitch/volume; pause/resume/stop; current-sentence feedback; opt-in local document/position resume; exports and transformation transfer. PDF max 100 pages, scanned-page OCR max 20 per document, input max 5 MB. Reading order remains dependent on document structure and OCR quality.
- Captions: explicit-start browser speech recognition, visible microphone state, language/size controls, full-screen display, editable transcript and approximate timed exports. Browser support and vendor processing vary; no speaker identification claim.
- Media: audio/video preview, supported browser codec decoding to WAV, direct Groq transcription adapter and queued processing, temporary retention, cancellation and bounded retries, timed segment editing and validation, TXT/SRT/VTT export, Reader/Simplify/Translate transfer. Direct input max 20 MB; background audio max 10 MB; duration max 10 minutes. Cancellation is best effort after provider processing starts; queue state uses eventually consistent KV.
- Simplify, summary and translation adapters, separate original/generated text and shared exports. Provider-dependent results await secrets and live verification.
- Screen Assist: explicit window/tab/display selection, preview and stop, on-demand descriptions and optional 10-second continuous assistance and speech. This uses selected visible content, not hidden OS controls. Sharing was not silently activated in verification.
- Windows native companion: local accessibility-text extraction from a selected application using UI Automation, installed speech voices, playback/rate controls, export and optional foreground-app hotkey. No screenshots, microphone recording or provider upload. Compilation and real Notepad text extraction were verified. Other app compatibility, hotkeys, full playback/export behaviour and installer distribution still need verification. The executable is unsigned; no security-warning bypass is recommended.
- Web Reader: explicit trusted public host allowlist, HTTPS-only fetching, no redirects/credentials/custom ports, bounded responses, headings and referenced link preservation, paste fallback. Arbitrary sites are intentionally unsupported to keep backend fetching restricted.
- Audit: static HTML heuristics and real axe-core evaluation of sanitized rendered markup, supported public-URL loading and report export. Sanitization changes original styling/behaviour; this cannot certify live-site contrast or complete WCAG conformance.
- Signed-in private saved text, explicit cloud preference save/load, opt-in metadata-only history, feedback submission/owner deletion, admin feedback review and cloud-data cleanup before account deletion.
- Admin foundation: server-verified Firebase JWT and admin claim, maintenance/announcements, server feature flags/text limits, privacy-preserving approximate request/error/rate-limit/token statistics and configuration audit records. No private saved documents are exposed to admins. Full Firebase user-count, billing telemetry and comprehensive queue statistics need additional administrative service integration.
- Accessibility themes, presets, readable fonts, preferred spoken language, text/spacing/target controls, keyboard skip/focus handling, announcements and reduced motion. PWA manifest/PNG icons and offline app shell; no sensitive uploads are intentionally cached by the service worker.
- Configurable Groq/OpenRouter/Gemini orchestration with fixed endpoints, capability-specific model configuration, live catalogue availability checks, bounded retries/backoff, timeouts, circuit breakers, fallback and structured output checks. Groq/Gemini image capability must also be verified against current model documentation.

## Verified evidence

Production frontend builds and API/Pages Function type checks passed during implementation. The Windows companion compiled locally. Dependency installation reported zero known npm advisories after updates; this is not a complete security audit.

Live checks using actual services/Computer Use (not mocked AI results):

- Firebase: two synthetic account registrations, password sign-in, own cloud preferences/content write/read, cross-user read denial (403), malformed-record denial (403), cleanup and deletion of both disposable accounts. Evidence: LIVE-ACCOUNT-EVIDENCE.json. Google sign-in and email delivery remain unverified.
- Deployed API: status 200, unauthenticated admin denial 401 and disallowed origin denial 403; genuine synthetic processing request returned the expected missing-provider configuration error.
- Native: selected a synthetic Notepad window; its actual text appeared in the companion's extracted-text field.
- Reader: an image-only sample PDF produced the expected heading and two lesson sentences through local OCR, with a page section entry.
- Demo: generated a real video containing synthetic device speech and transferred the resulting file directly into Media.
- Axe: found the deliberately unnamed button and missing image alt in synthetic markup. Fixed an iframe-context defect and reran successfully.
- App self-review: Overview, Reader, Captions and Settings each reported zero automated WCAG-tagged axe violations for the checked states. Overview had one incomplete/manual-review check. Settings at a 360-pixel viewport had no horizontal overflow. Keyboard activation of Skip to content moved focus to main. These limited checks are not a WCAG certification or comprehensive screen-reader audit.
- Development navigation timings observed in this browser: Overview DOMContentLoaded 501 ms/load 684 ms; Reader 290/392 ms; Captions 253/357 ms; Settings 179/282 ms. These are local development navigation observations, not Lighthouse scores, cold mobile-network results or production field measurements.

## External actions and remaining release work

1. Install provider secrets and verified models now; see API-KEYS.md. This is required for live AI descriptions, simplification, translation and audio transcription. No successful AI processing is claimed.
2. Sign in to the app with the intended owner account and assign its Firebase admin claim through a trusted administration environment. No default admin or email-based bypass exists.
3. Verify Google sign-in/email flows, microphone permission/captions, actual screen selection, provider output/fallback, queued transcription and subtitle correctness with permissioned inputs and consenting users. Provider-dependent verification cannot finish without keys.
4. Finish broader keyboard/screen-reader/zoom/device/offline and production performance review. Review prototype Firestore rules before broadly sharing the app. Sign the Windows distribution and check additional applications/platforms before claiming universal native compatibility.
5. Review draft privacy/terms and the final product scope before merging/releasing. Remaining advanced integration work includes complete admin user-count/billing/queue telemetry; no data or scores have been invented to fill it.

No production readiness, complete WCAG compliance, universal app support or completion of the entire master specification is claimed.

## Published completion batch

The original PR #1 was merged externally at b1c0b71. New work is reviewed in draft PR #2: https://github.com/aurorasoftware-labs/aurora_access/pull/2. The follow-up commit is 13967d15e4c9b544cb0f5ba3e58fa440350b3c6e.

Cloudflare reported successful deployment of https://0c7a73e7.aurora-access.pages.dev with stable branch alias https://codex-aurora-access.aurora-access.pages.dev. GitHub Actions Build run 50451235780 reported success for that commit. The deployed Worker secret-name list remained empty after the API update. No AI result is claimed.

## Deployed review observation

On https://0c7a73e7.aurora-access.pages.dev/ the production build rendered successfully. Its optional live axe self-review reported zero automated rule violations and one manual-review check in the observed Overview state. At viewport width 1280, document width was 1265 (no horizontal overflow). Browser Navigation Timing measured DOMContentLoaded 2630 ms and load 3075 ms for this one navigation. These are production-build browser observations, not Lighthouse scores or field data. The Windows CI artifact AuroraAccess-Windows-Companion was confirmed present, unexpired, in successful run 50451235780.

## Personal keys and login demo update

The key-ownership model has changed as requested: personal AI requests now require visitor-provided provider credentials in tab memory; owner PROVIDERS/Groq secrets are restricted to a separate fixed-synthetic-sample demo. The login screen has Try demo and Continue as guest. Personal API key controls are separate from Firebase account credentials, remain in React memory, and clear on reload. No personal credentials are written to Firestore or browser storage.

Direct requests use ephemeral credentials. Personal queued audio requires separate explicit consent and stores only an authenticated encrypted credential envelope in the expiring job record. The Worker holds a dedicated JOB_CREDENTIAL_KEY secret; envelopes are removed with media input on completion/cancellation and expire for queued jobs. No plaintext key is exposed by status or job responses.

A dedicated demo rate limiter is deployed. Live synthetic API checks confirmed: custom content on /api/demo rejected with 400, normal requests without personal keys returned the personal-connection setup error, and fixed demo requests returned the honest missing-owner-configuration error. No successful live AI generation is claimed. See API-KEYS.md for precise Cloudflare steps.

## Published personal-key and login-demo verification

Draft PR #3: https://github.com/aurorasoftware-labs/aurora_access/pull/3. Deployed login preview: https://cfedbae1.aurora-access.pages.dev/account. Cloudflare deployment cfedbae1-9760-4b2f-971d-a6fecfa5e93e and GitHub Build run 50453406853 reported success.

Real ChatGPT-browser verification confirmed the sign-in screen's Try demo / Continue as guest controls, the three-provider personal connection panel and password-masked key inputs. Try demo navigated to the fixed-sample live demonstration, which reported the genuine missing-owner-provider configuration error after a synthetic request. No successful AI processing is claimed. Temporary job credential protection is configured; owner AI provider secrets remain unconfigured as last inspected.

## Preconfigured model defaults

Owner demo setup now needs only GROQ_API_KEY, OPENROUTER_API_KEY and GEMINI_API_KEY secrets. Text/vision defaults and whisper-large-v3-turbo transcription are configured in packages/shared/provider-defaults.ts, shared by the Worker and personal-key form. Owner JSON configuration remains backward-compatible; individual key secrets take precedence. Defaults were checked against current official documentation, and the OpenRouter public catalogue confirmed the selected Scout model's image/text modalities. Account-level availability is checked at runtime. No live generation is claimed without real keys.


### Standalone login and explicit workspace entry

The `/login` page (also available at `/auth/login`) uses a centered standalone card without the workspace sidebar. It supports email/password sign-in, account creation, Google sign-in, password reset, and explicit guest entry. The fixed-sample demo and public information pages remain available without entering the workspace.

Workspace routes wait for Firebase authentication to resolve and redirect visitors who have neither signed in nor chosen guest access to login before rendering tool components. The requested path and query are restored after entry. Choosing guest is remembered for the tab session; signing in clears that guest choice so signing out returns to the entry screen. The account route redirects signed-out visitors to the same standalone login.

This is a navigation gate for a product that deliberately supports guests; it does not replace API authorization or Firestore rules. Guest content does not sync to Firebase, personal API keys remain in memory, and existing provider consent and private-data rules still apply.

Validation: TypeScript/API checks and production build passed. Live browser checks verified direct Reader-to-login redirection, guest return to Reader, account creation and reset views, and a login DOM with no workspace sidebar or horizontal overflow. No real credentials were entered in those UI checks.


### Persistent demo allowance and management

Only `/api/demo` uses the owner's provider keys with fixed preset inputs. Its 10-attempt allowance is now stored in the `aurora-access-demo` D1 database through the `DEMO_DB` binding. A conditional atomic SQL update reserves one attempt before provider processing; concurrent requests cannot overdraw the balance. Validation failures, missing provider configuration, maintenance and rate-limit rejections do not consume attempts. A provider attempt counts even if it fails or the browser cancels, because the provider may already have billed it.

Anonymous visitors share an allowance per network (Cloudflare's connecting IP), including after signing in. The stored access ID is an HMAC of that address with the server-held `DEMO_ID_SECRET`; raw addresses are not stored. Reloading, clearing local storage, and using another browser on the same network do not reset the counter. Shared networks share a balance, and changing network can create a new allowance; this is not a unique-person identity system. Preserve `DEMO_ID_SECRET` to preserve access IDs. No automatic time reset is applied.

The demo shows the remaining balance and access ID. At zero, its Run button is disabled and the API rejects further processing with `DEMO_EXHAUSTED` and HTTP 403. The request-more link opens a WhatsApp draft to +91 98927 58104 with the access ID; it never sends a message automatically. Visitors can refresh their allowance after an owner update.

Management is linked from the signed-in account page and workspace navigation, at `/management` (the existing `/admin` route also works). Its demo section lists the latest 100 allowances, supports exact-ID lookup, and replaces an existing balance with an integer from 0 to 100,000. A reset preserves lifetime attempts and writes an audit record in D1 in the same transaction. The server verifies Firebase tokens; only `demoManager: true` or the existing `admin: true` custom claim can manage balances. The narrower demo-manager claim cannot access system configuration or private user content. No account has automatically been granted this role; the owner's intended account must be confirmed before activation.

Deployment: D1 database b68392c8-8777-4837-b654-7a189f278884 was created and `migrations/0001_demo_quota.sql` applied. `DEMO_DB` and an automatically generated secret `DEMO_ID_SECRET` were bound to the API Worker. All existing provider and queue credential secrets were preserved.

Validation after implementation: production build passed; seven focused checks passed for initial quota, simultaneous reservations, resets, invalid balances, identity persistence, request rejection and role isolation. A live D1 check with an isolated synthetic record allowed exactly 10 of 20 simultaneous reservations, stopped at zero, and reset to 23 while preserving lifetime usage. Its fixture was removed. No provider calls were made for those checks. Account activation and an authenticated owner UI reset remain pending account confirmation.
