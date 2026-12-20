# Aurora Access — current implementation report

This report supersedes earlier foundation-status notes. The latest review branch is `codex/aurora-access` in `aurorasoftware-labs/aurora_access`.

## Final feature batch: 14 workspace improvements

The final requested scope is implemented and frozen. `/home` is the workspace entry, `/start` chooses a goal, and `/learn` connects the lesson steps. The other final routes cover review, receipts, sharing, visibility, undo/redo, selective processing, translated subtitles, saved-text search, coverage, OCR proofreading and print. See [FINAL-14-PROGRESS.md](FINAL-14-PROGRESS.md) for exact bounds and verification. The previous preset demo remains available; competition evidence/video work is deferred as requested. The directory now lists 74 additions plus separate original core modules.

## Previous batch: 35 tools and first-account setup

The new batch adds 35 independently addressable tools and a six-step profile/accessibility/privacy/API setup flow. The searchable directory now includes 60 tools across both batches. See [the latest feature matrix](FEATURE-35-PROGRESS.md) and FEATURE-35-EVIDENCE.json for exact scope and verification boundaries. Profiles are owner-scoped, optional device content is explicitly saved, and the shared feature board requires authentication with server-enforced voting and moderation rules. Keys remain excluded from profiles and exports. Existing/new accounts missing the new profile complete setup once.

## Previous batch: 25 additions

All 25 requested additions are implemented with independent routes, a searchable `/tools` directory and normal browser history. See [the feature matrix](FEATURE-25-PROGRESS.md) for the complete list, behaviour boundaries and verification evidence. New optional capabilities include bilingual captions, document study tools, private cross-device bookmarks, downloadable English WAV speech, seven OCR language packs, extension context actions and atomic daily demo budgets. Frontend release awaits PR merge; backend migration and bookmark rules are deployed.

## Architecture and services

Cloudflare Pages hosts React/TypeScript/Vite. Its API service binding reaches `aurora-access-api`, with KV temporary job state, a media queue, and the `aurora-access-demo` D1 database for atomic quotas, allowance audit records and aggregate queue observations. Firebase Authentication and owner-scoped Firestore hold optional preferences, saved text, history and feedback. Groq, OpenRouter and Gemini adapters are configured; their keys remain Worker secrets for preset demos and visitor-supplied memory-only keys for personal processing.

The API Worker and all three D1 migrations have been deployed. Frontend changes are reviewed through the repository PR and Pages preview before merging. Existing provider and credential-protection secrets were preserved. No account role was granted automatically.

## Feature implementation

| Area | Current behaviour |
| --- | --- |
| Vision | Upload/drop/paste/camera input, six description modes, follow-up questions, OCR/model extraction and shared read/copy/export/translate controls. |
| Reader | Local PDF/DOCX/TXT/Markdown extraction, seven-language scanned-page OCR, sections and optional position resume, sentence feedback, installed voices, playback and shared transformations. |
| Captions | Explicit microphone start, separate pause/stop and resume, Classroom/Conversation/Presentation/Meeting display modes, language/size/background settings, editable transcript and TXT/SRT/VTT export, copy and transfer. No speaker-identification claim. |
| Media | Supported browser audio/video decoding to WAV, personal Groq transcription, queued jobs, cancellation/retry, timed caption editing/preview and exports/transfers. |
| Comprehension | Simplification and summaries, plus explicit glossary, key-takeaway and numbered explanation formats. Source meaning/qualifications and untrusted-input instructions are retained in provider prompts. |
| Translate | Seven prioritised languages, transferred images/documents/transcripts, speech using available device voices, copy and export. |
| Web Reader | Restricted HTTPS public-host extraction remains protected against arbitrary backend destinations. Saved HTML/TXT/MD import runs locally. The browser extension sends selected text or a visible article directly to Reader after a click, without screenshots or an AI call. |
| Audit | Static findings, sanitized-render axe-core checks, findings export and a separate opaque-sRGB contrast calculation with AA/AAA thresholds and export. Sanitized previews cannot certify original-site styles or behaviour. |
| Voice navigation | Explicit optional microphone control for navigation, reading start/pause/stop, text size and contrast; conventional controls remain available. |
| Preferences / workspace | Themes, fonts, spacing, targets, motion, preferred language/voice/caption background, local guest preferences and explicit signed-in cloud sync; shared content moves between tools. |
| Accounts / management | Email/Google/guest/reset/verification/deletion, private saved text, optional history and feedback. Server-verified admin claims protect system management; the narrower demoManager claim manages demo allowances and global demo budgets. |
| Demo | Genuine provider processing of fixed synthetic data using owner keys. Ten total attempts per network, not per refresh; exhausted requests are blocked and offer a WhatsApp draft to +91 98927 58104. Custom balance changes are atomic and audited. |
| Distribution / PWA | Initial JS/CSS and icons are precached by build version. Feature engines cache after use; API responses/uploads/cloud records are excluded. Windows builds include signature status/checksums and an optional certificate-based signing path. |

## Important limits

Document input is capped at 5 MB, 100 PDF pages and 20 OCR pages; OCR is currently English. Direct media is limited to 20 MB and 10 minutes; background audio is limited to 10 MB. Browser codecs, speech recognition and installed voices vary. Cancellation after provider submission is best effort.

Demo allowances identify networks using a secret HMAC of Cloudflare's connecting address. No raw IP is retained. Shared networks share an allowance; a changed network may receive a new allowance. Attempted provider processing counts even on failure/cancellation; validation, unavailable configuration and throttling do not consume it.

The browser bridge targets the production Aurora origin only. Transfer IDs, never page text, appear in URL fragments. Captured plain text is held temporarily in extension session memory, bound to its destination tab, consumed once and access-expires after one minute; a periodic cleanup removes expired transfers. Extension-store installation, protected pages and embedded cross-origin frames have platform restrictions. The bridge has package and message-isolation checks, but a new installed-extension end-to-end run has not been claimed.

Windows reading depends on the target app's UI Automation data. The focused-control function is exposed through an opt-in Ctrl+Alt+F shortcut so clicking Aurora does not read Aurora's own focused button. The current executable is **NotSigned**; no certificate or security-warning bypass was fabricated. Browser reading offers a cross-platform option for supported webpages, not universal native-app control.

## Administrative analytics

The management overview provides provider/request observations, total demo networks/attempts/exhaustions, recent balance changes and recent queued/processing/complete/failed/cancelled job counts. Queue observations contain only random IDs, status and timestamps. Views exclude expired observations; this is application state, not a fabricated Cloudflare transport backlog. Existing KV provider/request aggregates are approximate, not billing records.

The project-wide Firebase account-count connector uses a separate `FIREBASE_METRICS_SERVICE_ACCOUNT` Worker secret with `firebaseauth.users.get` access. It verifies the project, requests only local IDs from the fixed Google API, returns only the count, and bounds a scan at 10,000 accounts with an explicit partial indicator. No credential has been installed; the UI reports unavailable until configured. It neither grants roles nor returns identities/password data.

## Verification evidence

The user reported on 2026-12-19 that previous live verification was completed and all flows worked. No detailed browser/input log was supplied; this is recorded as user acceptance, not newly claimed assistant execution. Those paid/provider flows were not repeated in this batch.

Assistant checks for the new batch: production build and API typecheck passed; 15 focused checks passed; production dependency audit reported zero advisories. Known contrast pairs, provider-format routing through synthetic responses, quota boundaries/concurrency, aggregate queue privacy, role isolation, one-time destination-bound extension messages and built-worker offline navigation were checked. No provider credits were used.

Real browser checks on the new local UI observed zero automated axe violations and zero incomplete checks for Simplify with Glossary selected, Audit with the new contrast control, and Captions with Presentation selected. Each checked view had no horizontal overflow at 1280 px. The actual navigation observations were respectively 751/782 ms, 487/545 ms and 164/169 ms (DOMContentLoaded/load). These are local browser observations, not Lighthouse scores or field measurements. See RELEASE-REVIEW.json.

Earlier evidence includes a real scanned PDF extraction, native Notepad text extraction, synthetic media transfer, and Firebase account registration/login/owner data isolation/deletion (LIVE-ACCOUNT-EVIDENCE.json).

## Remaining external steps

1. Confirm the intended management account before its role is granted. An earlier automatic approval review rejected granting access to an inferred support email; no email bypass or indirect role grant was added.
2. Configure the read-only Firebase metrics credential if a project-wide account census is needed. The integration code is complete; a number is not invented without access.
3. Supply Windows signing credentials through approved CI secrets if signed distribution is required; current unsigned builds are labelled.
4. Review/install or publish the packaged browser extension and merge the frontend PR. A certificate, store approval, exhaustive assistive-device testing and full WCAG certification cannot be generated by implementation alone.

No blanket production-readiness, universal app support or full WCAG-compliance claim is made.
