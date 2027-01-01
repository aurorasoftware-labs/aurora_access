# Aurora Access

**A digital world without barriers.** An accessibility workspace by Aurora Software Labs, built for **TC3 — Accessible Everything** in the ATLAS Prompt to Product hackathon.

Read documents aloud, follow captions, understand images, simplify or translate content, and build accessible study material. Each tool has its own URL, with normal refresh, bookmarks and browser Back/Forward support.

[Open Aurora Access](https://aurora-access.pages.dev/) · [Try the preset demo](https://aurora-access.pages.dev/demo) · [Choose a task](https://aurora-access.pages.dev/start)

## Start here

- **Try the demo:** fixed synthetic examples use the owner's server-held provider keys. No account or personal key is required.
- **Explore as a guest:** choose **Continue as guest** to use the workspace. Local reading, editing and other browser tools do not require an AI key.
- **Create an account:** complete the six-step setup for profile, text/display preferences, speech/captions, privacy and personal AI connections. Existing accounts without a completed setup profile also complete this once.
- **Process personal content with AI:** enter your own Groq, OpenRouter or Gemini key during setup or under account connections. Model defaults are prefilled. Keys stay in tab memory and clear on reload or account change.

The owner-funded demo is restricted to its preset data. Personal requests never fall back to the owner's keys. Entering a key alone does not make a paid request; AI processing requires an explicit action and consent.

## What you can do

| Area | Capabilities |
| --- | --- |
| Reading and OCR | Local PDF, DOCX, TXT and Markdown extraction; selectable PDF pages and document sections; seven OCR languages; image/text proofreading; processing coverage; device speech, focus reading and bookmarks. |
| Captions and media | Explicit-start live browser captions, bilingual captions, timed transcript editing/search, manual speaker labels, personal-key Groq transcription, translated SRT/VTT and a separate caption presentation window. |
| Vision and comprehension | Image descriptions, visible-text extraction, chart explanations, editable alternative text, simplification, summaries, glossary, key takeaways and step-by-step explanations. |
| Languages and study | Translation terminology, parallel reading, provider comparison, source-linked Q&A/summaries, flashcards, spaced repetition, comprehension quizzes and a reviewed lesson workflow. |
| Documents and sharing | Batch processing and explicit recovery checkpoints, extracted-PDF text annotations, comparison, templates, structural accessibility checks, real DOCX export, selected-content ZIP bundles and print layouts. |
| Personal workspace | Goal launcher, favourites, recent tools, simplified navigation, account setup, accessibility profiles, bounded in-memory undo/redo, saved-text search and optional private cloud storage. |
| Communication and navigation | Editable speech boards, pronunciation controls, custom keyboard/voice navigation, switch scanning, table/MathML reading and unencrypted EPUB/DAISY package support. |
| Privacy and management | Local redaction previews, metadata-only processing receipts, account/device exports, session controls, role-protected demo allowances/budgets and an authenticated feature request board. |
| Web and desktop access | Web Reader, packaged browser extension actions, restricted public-page extraction/audits, explicit screen sharing and a Windows companion. Browser and OS permissions limit coverage. |

The directory contains **74 additions across the three implementation batches**, alongside the original core modules. Feature scope is frozen; remaining work focuses on acceptance, fixes and release preparation.

### Useful routes

| Route | Purpose |
| --- | --- |
| `/home` | Personal dashboard; the root workspace redirects here. |
| `/start` | Choose a goal and find the appropriate tool. |
| `/tools` | Search the tool directory and manage favourites. |
| `/welcome` | Guided profile, accessibility, privacy and API setup. |
| `/learn` | Source → simplify → optional translation → device speech → comprehension. |
| `/documents/select` | Choose pages or sections before processing. |
| `/documents/coverage` | Inspect extracted, failed, skipped, partial and cancelled units. |
| `/reader/proofread` | Compare an image with editable local OCR text. |
| `/review/meaning` | Review tracked differences between source and AI output. |
| `/privacy/receipt` | Inspect metadata for instrumented actions in this tab. |
| `/export/bundle` | Package selected available text, captions and a structured document. |
| `/settings/workspace` | Choose visible tools or restore the full workspace. |
| `/demo` | Existing public preset demo. |
| `/management/budgets` | Daily demo controls for authorised management accounts. |

See the complete scope and limits in the [25-tool matrix](docs/FEATURE-25-PROGRESS.md), [35-tool matrix](docs/FEATURE-35-PROGRESS.md) and [final 14-feature matrix](docs/FINAL-14-PROGRESS.md).

## Privacy and storage

- Direct personal AI requests send selected content and the user's key over HTTPS through Aurora's API to the configured provider. Provider charges and retention terms apply.
- Keys are excluded from account profiles, preferences, receipts and export bundles. Opted-in queued media jobs use separate consent and temporary protected credentials; see the [implementation report](docs/IMPLEMENTATION.md).
- Documents are not automatically saved to an account. Device documents, annotations and batch checkpoints require explicit save choices; private cloud saves require sign-in.
- Workspace versions, current processing receipts and other temporary results stay in tab memory. Optional device collections remain until removed or their configured session cleanup runs.
- Receipts describe instrumented operations only. They do not reconstruct earlier sessions or establish a provider's deletion policy.
- The offline shell caches static application resources. OCR packs are prepared explicitly; API responses and user uploads are excluded from the service-worker cache.

## Demo allowances

Preset demo usage has a persistent **10-attempt allowance per network**, shared across examples, plus a configurable shared daily cap that defaults to **100 attempts per UTC day**. Network identity is not the same as a person or account. Attempts reserved before a provider failure can still count.

After network allowance exhaustion, the demo offers a WhatsApp draft requesting more usage. Authorised management accounts can set a custom remaining allowance, change the daily cap/alert threshold or pause the demo. These are request limits, not a monetary spending cap.

Management requires a server-verified Firebase `admin` or `demoManager` custom claim; ordinary account creation grants neither. The narrower role manages demo allowances and budgets, not general system configuration. See [API keys and demo management](docs/API-KEYS.md).

## Local development

Use **Node.js 24** and npm. From the repository root:

```powershell
npm ci
Copy-Item .env.example .env.local
```

Fill the public Firebase web configuration in `.env.local`:

```dotenv
VITE_FIREBASE_API_KEY=your_public_firebase_web_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_APP_ID=your_web_app_id
VITE_API_URL=
```

Firebase web configuration identifies the project; it does not replace Authentication or Firestore Security Rules. Never put provider keys or service-account credentials in `VITE_*` variables.

Run the frontend and API in separate terminals:

```powershell
npm run dev
```

```powershell
npm run api
```

Open `http://127.0.0.1:5173`. Vite proxies `/api` to the local Worker on port `8787`; the API script sets the matching local allowed origin. Local owner-demo credentials, if needed, belong in `.dev.vars`, which is ignored by Git. Personal keys can be entered in the UI instead.

`wrangler.toml` contains the existing deployment's resource bindings. Replace those IDs/project settings for a separate installation before deploying or connecting remote resources. Remote queue/D1 behaviour is separate from a frontend-only development session.

### Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Vite frontend. |
| `npm run api` | Start the local Worker API. |
| `npm run build` | Check frontend/API types and build `dist/`. |
| `npm test` | Run the focused Vitest suite. |
| `node --test tests/central-maintenance.test.mjs` | Check central maintenance behaviour. |
| `npm run check` | Run frontend type checks, Vitest and the production build. |
| `npm run format` | Format supported source/documentation files. |

## Cloudflare and Firebase deployment

The existing deployment uses **Cloudflare Pages** for the frontend, a separate **Worker API**, and **Firebase Authentication/Firestore** for accounts and private cloud data.

1. **Pages:** project `aurora-access`, production branch `main`, build command `npm run build`, output directory `dist`, Node 24. Configure the public Firebase `VITE_*` variables for each intended environment.
2. **Same-origin API:** bind Worker `aurora-access-api` to the Pages service-binding name **`API`**. The Pages Function in `functions/api/[[path]].ts` forwards requests. Keep `VITE_API_URL` empty for this setup.
3. **Worker resources:** configure `STATE` KV, `MEDIA_QUEUE` producer/consumer, `DEMO_DB` D1 and the rate-limit bindings in `wrangler.toml`. New installations must provision their own resources and apply all SQL migrations in `migrations/`.
4. **Owner demo secrets:** set `GROQ_API_KEY`, `OPENROUTER_API_KEY` and `GEMINI_API_KEY` on the **API Worker**, not the Pages frontend. Models are preconfigured and runtime availability checks can fail or fall back as providers change. Existing managed `DEMO_ID_SECRET` and `JOB_CREDENTIAL_KEY` must be preserved; new installations need their own initial values.
5. **Firebase:** enable Email/Password and Google sign-in, configure authorised application domains, and deploy the repository's Firestore rules/indexes to the intended project. Rules enforce ownership, bounded schemas and management permissions; do not replace them with public write access.
6. **Release:** deploy the Worker when API code changes. Merging a frontend PR to `main` triggers the connected Pages production build; branch pushes create previews.

Provider secrets can be entered through **Cloudflare → Workers & Pages → aurora-access-api → Settings → Variables and Secrets → Secret**, or with Wrangler:

```powershell
npx wrangler secret put GROQ_API_KEY
npx wrangler secret put OPENROUTER_API_KEY
npx wrangler secret put GEMINI_API_KEY
```

The existing deployment uses Firebase project `asl-aurora-access`. Review [API configuration](docs/API-KEYS.md), [current progress](docs/PROGRESS.md) and the checked-in deployment files before configuring a new environment. Optional account-count metrics, management-role activation, Windows signing and extension publication require their separate owner setup.

## Architecture and repository map

```text
apps/web/src/             React/TypeScript UI, core tools and account setup
  enhancements/          First 25 tool additions
  advanced/              Further 35 tools
  finish/                Final 14 workspace improvements
apps/api/                Worker provider routing, jobs, demo quotas and management
apps/browser-extension/  Browser text transfer and context-menu actions
functions/               Pages API proxy and central maintenance middleware
packages/shared/         Shared types, preferences, model defaults and utilities
firebase/                Firestore rules and indexes
migrations/              D1 demo quotas, observations and budget migrations
public/                  Static assets, offline shell, OCR packs and downloads
scripts/                 Packaging, verification and asset preparation
tests/                  Focused checks and maintenance checks
docs/                   Implementation scope, setup, verification and distribution
```

The UI uses React, TypeScript, Vite and React Router. Local extraction uses PDF.js, Mammoth and Tesseract.js; exports use `docx` and `fflate`. AI adapters support Groq, OpenRouter and Gemini. See [third-party notices](docs/THIRD-PARTY.md), [browser extension](docs/BROWSER-EXTENSION.md) and [Windows companion](docs/WINDOWS-COMPANION.md).

## Verification and practical limits

Recorded verification for the final feature release includes:

- Production build and frontend/API type checks; **50 focused automated checks plus 3 maintenance checks** passed.
- Real-browser reload checks for all 14 final routes and the 74-tool directory, plus lesson undo/redo, selected-section handoff, favourites, simplified navigation/recovery, saved-text search and metadata-only save receipts.
- ZIP/DOCX structure checks, controlled PDF extraction/coverage checks and synthetic provider checks for subtitle IDs and unchanged timestamps.
- Earlier live Firebase checks for account/profile/bookmark isolation and feature-board permissions. Records are linked from the [implementation report](docs/IMPLEMENTATION.md).

Final verification did **not** make paid provider calls. Full live AI lesson/subtitle output acceptance, OCR imports, cloud-search UI and printer/cross-browser output still require acceptance. Earlier user-reported live success is separate from these assistant-run checks.

Meaning-preservation checks are heuristic. PDF annotations attach to extracted text rather than the original PDF canvas. EPUB/DAISY support unencrypted local packages; captions, speech, screen sharing and native-app integration depend on browser/OS capabilities and consent. No universal app compatibility, full WCAG/PDF-UA certification or signed Windows binary is claimed.

See [the final scope and limits](docs/FINAL-14-PROGRESS.md) for request sizes and workflow boundaries. Feature implementation is complete for the agreed scope; verification, fixes and submission preparation remain distinct activities.

## Contributing and license

Aurora Access is available under the [MIT License](LICENSE). To contribute, read [CONTRIBUTING.md](CONTRIBUTING.md), the [change approval workflow](CHANGES.md), and [AGENTS.md](AGENTS.md) if you use a coding agent. The repository owner reviews proposed changes before commit, push, or PR creation, and approves merge and deployment separately. Report vulnerabilities privately as described in [SECURITY.md](SECURITY.md). Bundled third-party assets retain their own licenses; see [third-party notices](docs/THIRD-PARTY.md).
