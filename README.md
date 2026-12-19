# Aurora Access

A digital world without barriers. Built by Aurora Software Labs for TC3 — Accessible Everything.

## Development

Node 24 and npm are required. Run `npm ci`, then `npm run dev`. In a second terminal run `npm run api`. For local API development set ALLOWED_ORIGIN to the exact Vite origin (`http://localhost:5173` or `http://127.0.0.1:5173`) in `.dev.vars`. Copy `.env.example` to `.env.local` and fill the Firebase public web configuration. Never put provider credentials in VITE variables.

`npm run build` creates `dist/`. API code is in apps/api, React in apps/web and export/preference utilities in packages/shared. No paid infrastructure is required by the code; provider usage may incur charges under your own account settings.

## Implemented workflows

- Guest dashboard, accessible navigation, dark/light/high-contrast themes and locally persisted display/speech preferences.
- Reader: local PDF/DOCX/TXT/Markdown extraction, editable text, browser speech with voice/rate/pitch/volume controls, pause/resume/stop, boundary feedback, text export and transfer to AI tools.
- Captions: explicit-start browser recognition, visible microphone status, language selection, editable transcript, full-screen mode, TXT and approximate SRT/VTT exports. Edits disable timestamped exports.
- Vision: image selection, drop/paste, mobile camera input, modes including OCR requests, follow-up question field, provider-generated descriptions and shared export/read/translate/simplify workflow.
- Simplify, summaries and translation through configurable server-side providers.
- Media: audio/video preview, Groq transcription, timestamped caption preview and exports. 20 MB/10 minute limits. Provider support determines accepted codecs.
- Static HTML audit with actionable findings and JSON export. Scope is explicitly limited; no WCAG certification.
- Synthetic classroom notes, account UI and Firebase adapter, privacy/help information, offline shell and local preferences.

## External configuration

Firebase project created through integration: `asl-aurora-access`.
Web app: `1:804147427658:web:7e0c6b57e73294aa3de9b3`.
Existing Cloudflare Pages project: `aurora-access`.
Repository: https://github.com/aurorasoftware-labs/aurora_access
Branch: codex/aurora-access.

See [deployment](docs/DEPLOYMENT.md), [architecture](docs/ARCHITECTURE.md), [progress](docs/PROGRESS.md) and [implementation report](docs/IMPLEMENTATION.md).

## Verification status

Automated and live tests are deferred at the user's request until implementation is ready. No live AI or browser speech success is claimed. Never treat successful compilation as evidence of live provider functionality.

## Current setup

Firestore STANDARD database now exists in asia-south1 and prototype owner-scoped rules are deployed. The API Worker and its Pages API service binding and media queue are deployed. Install provider secrets next; their deployed list is empty. For native cross-app control, a companion application remains needed; the current Screen Assist uses explicitly selected browser window/screen sharing.

The latest scope, verification and remaining work are recorded in docs/IMPLEMENTATION.md. Older baseline statements above must be read with that report.

## Recent completion batch

Added scanned-PDF OCR, heading navigation, timed caption editing, feedback management, server feature flags/text limits and provider metrics, optional onboarding, readable fonts/language preference, public information pages, proper PWA PNG icons, synthetic speech/video inputs and a compiled Windows companion. Real checks passed for scanned-PDF OCR, native Notepad text extraction, generated-video transfer and Firebase account/data isolation and deletion. Provider credentials are still required for genuine AI verification; installation steps are in docs/API-KEYS.md.
