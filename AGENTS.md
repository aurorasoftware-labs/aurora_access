# Aurora Access development instructions

Read [README.md](README.md), [CONTRIBUTING.md](CONTRIBUTING.md), [CHANGES.md](CHANGES.md), [SECURITY.md](SECURITY.md), and the relevant files under `docs/` before editing. Inspect the actual implementation and preserve unrelated work.

The owner must approve the exact reviewed changes before committing, pushing, or opening/updating a PR. Merge, release, and deployment need separate owner approval. Follow the review and handoff process in [CHANGES.md](CHANGES.md). Do not treat an earlier approval as permission for a new diff.

Use Node.js 24 and `npm ci`. Run checks appropriate to the change and report exact results; `npm run check` includes type checks, tests, and build. Never claim a live provider, accessibility, browser, or deployment check passed unless it actually ran. Keep provider keys and service credentials server-side. Treat uploads, extracted content, and model output as untrusted. Preserve keyboard access, semantic HTML, reduced-motion behavior, and explicit camera/microphone consent. Do not weaken Firestore rules or expose user content in logs or fixtures.
