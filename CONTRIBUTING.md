# Contributing to Aurora Access

Read [CHANGES.md](CHANGES.md) for how to find files, review a diff, and get owner approval before committing, pushing, or opening a PR. Merge and deployment require separate approval.

Use Node.js 24 and `npm ci`. Keep provider keys server-side. Respect guest access, semantic HTML, keyboard controls, reduced motion, and explicit camera/microphone consent. Do not log user content or execute extracted HTML. Keep changes focused and document external provider limitations.

Run `npm run check` for changes that affect the application, and `npm run format` for supported source and documentation files. Report the actual commands and results, including any checks that could not run. Changes to API boundaries, Firebase rules, deployment configuration, or accessibility behavior need focused review and relevant verification. Live checks require a configured environment; do not describe them as complete based only on local tests.

See [SECURITY.md](SECURITY.md) for private vulnerability reporting and [LICENSE](LICENSE) for the project license. Third-party assets retain their own licenses; see [docs/THIRD-PARTY.md](docs/THIRD-PARTY.md).
