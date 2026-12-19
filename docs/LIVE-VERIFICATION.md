# Live verification and acceptance

On 2026-12-19 the user reported completing previous live verification and stated that all flows worked. This is user-reported acceptance; detailed inputs/browser logs were not supplied. The steps below remain a reproducible checklist, rather than a claim that the assistant executed every item. New release checks are recorded separately in RELEASE-REVIEW.json.

1. Start as guest; navigate every route by keyboard, inspect focus order and mobile/200% zoom layout.
2. Upload PNG/JPEG/WebP, consent, obtain a genuine description, ask a follow-up and pass text to Reader/Simplify/Translate. Repeat with provider failure and absent credentials.
3. Load synthetic notes and real permissioned PDF/DOCX/TXT/MD. Check extraction and reading order, voices, speed, pause/resume/stop and exports. Try a scanned PDF and oversized file.
4. On supported HTTPS Chrome/Edge, grant microphone permission, caption consenting speech, stop and verify microphone off. Edit transcript; verify timed exports disable. Check SRT/VTT before edits and unsupported-browser errors.
5. Upload permissioned media, verify duration/size rejection, true transcript generation, caption preview, cancellation and subtitle timestamps.
6. Verify simplification/translation meaning and language with a competent speaker; try failures, offline and cancellation. Do not assume speech voices support every translation language.
7. Read supported public article, reject private IP/localhost/credentials/ports/redirects and try paste fallback.
8. Audit synthetic HTML; confirm fix suggestions and report scope. Review contrast/keyboard/ARIA manually with established tools.
9. Change every preference, reload, reset, switch themes. Check screen-reader status announcements and reduced motion.
10. Enable Firebase providers; register, verify email, reset password, Google sign-in, sign out and delete account after recent authentication. Confirm guest tools remain available.
11. Verify rate limiting, API CORS, headers, secrets excluded from bundles, no content logging or cached uploads. Check offline shell after a completed online visit.

Record browser, operating system, timestamp, input, expected/actual result and remediation for each item. No checkbox in this file is evidence of a passed check.
