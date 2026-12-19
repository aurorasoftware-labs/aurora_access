# Competition dossier — Aurora Access

## 1. Abstract

Aurora Access addresses TC3 — Accessible Everything with tools for image descriptions, spoken document reading and visible speech captions. The React application combines browser accessibility APIs with a stateless Cloudflare AI gateway. A shared content workflow enables reading, simplifying and translating without repeated uploads. The project is an implementation build awaiting live verification and service configuration, not a certified or completed production service.

## 2. Problem interpretation

Visual and hearing barriers can prevent access to images, documents and spoken information. Multiple representations help users choose how to access the same information without disclosing a disability.

## 3. Proposed solution

An immediately accessible guest workspace with Vision, Reader and Captions at its centre. Additional tools support comprehension, multilingual access, classroom notes and static accessibility review.

## 4. Innovation highlights

Content moves between tools; preferences apply across the interface; browser-local extraction avoids uploading ordinary documents; AI provider selection follows configured capabilities and availability.

## 5. Target audience

People who benefit from spoken text, visible captions, image descriptions, clearer language, multilingual access, keyboard navigation or adjustable presentation. No adoption or effectiveness study has been performed.

## 6. Feature matrix

| Module               | Implementation                                        | Verification                                |
| -------------------- | ----------------------------------------------------- | ------------------------------------------- |
| Vision               | Image inputs, modes, server AI routing                | Credentials and live checks pending         |
| Reader               | Local document extraction and browser speech          | Build passes; browser speech unverified     |
| Captions             | Browser recognition and transcript/subtitle exports   | Supported-browser live checks pending       |
| Simplify / Translate | Server provider adapters and shared output workflow   | Credentials pending                         |
| Media                | Groq adapter, preview, transcript editing and exports | Credentials and format verification pending |
| Web Reader           | Three trusted hosts plus paste fallback               | Live checks pending                         |
| Audit                | Static HTML heuristics and report export              | Manual accessibility checks required        |
| Voice control        | Explicit-start navigation commands                    | Supported-browser checks pending            |
| Accounts             | Firebase adapter and account controls                 | Provider enablement pending                 |
| Persistence / Admin  | Not implemented                                       | No completion claim                         |

## 7. Technology stack

React, TypeScript, Vite, Tailwind, React Router, Firebase Authentication SDK, Cloudflare Pages/Workers, Groq/OpenRouter/Gemini adapters, browser speech APIs, PDF.js and Mammoth.

## 8. Architecture

See ../ARCHITECTURE.md for the system, content flow, provider fallback, authentication and file-lifecycle diagrams. There is no Render service or persistent upload store.

## 9. User journey

Enter as guest → adjust presentation → choose a tool → provide content → consent if external processing is needed → receive output → read/simplify/translate/export. Originals and AI output are held separately in browser state.

## 10. Accessibility design

Semantic controls, skip link, focus indicators, route focus management, status announcements, contrast themes, text/spacing controls and conventional file inputs. WCAG 2.2 AA is a target, not a verified certification.

## 11. Privacy and security

No background microphone activation, no default persistent uploads, explicit AI consent, no ad trackers, fixed provider destinations, input limits and rate limiting. Browser speech services and external AI providers apply their own data terms.

## 12. Implementation evidence

See ../IMPLEMENTATION.md. Real Firebase resources were created and the existing Pages build was configured. No live AI success, user feedback or public application release has been demonstrated.

## 13. Testing evidence

Production compilation and separate API type checking passed. npm installation reports zero known dependency vulnerabilities after upgrades. Automated and live testing are deferred per user instruction. No accessibility or performance score is claimed.

## 14. Known limitations

See ../IMPLEMENTATION.md for the full list. In particular, AI secrets and Firebase Auth enablement are required; speech depends on browser support; timestamps are approximate; static audit is limited; persistence and administration are absent.

## 15. Future scope

Complete cloud preferences/history consent and deletion, secured administrative tools, durable media jobs, semantic document navigation, richer demonstrations, broader safe web extraction, axe integration and systematic live accessibility review.

## 16. Demonstration script

1. Open Overview as guest; show keyboard navigation and skip link.
2. Change text size and high contrast in Settings.
3. Open Classroom; send synthetic photosynthesis notes to Reader.
4. Choose an installed voice and demonstrate reading, pause and stop only after live verification.
5. Describe a permissioned image through configured Vision and point out the AI accuracy notice.
6. Transfer the result to Simplify, Translate and Reader.
7. Start Captions explicitly with a consenting speaker; stop and show transcript exports.
8. Open Audit, load synthetic HTML and explain the findings and manual-review limitations.
9. Show upload consent and privacy policy.

If providers are unavailable, demonstrate local tools and explain the failure. Never substitute an unlabeled cached result for live processing.

## 17. Three-minute presentation script

Aurora Access addresses Accessible Everything: the challenge of accessing information when its original format does not work for the person using it. An image may need a description. A document may be easier to hear. A conversation may need visible captions.

Our workspace brings those representations together. Guests can enter immediately. They do not need to create an account or disclose a disability. Presentation settings let them adjust contrast, size, spacing and speech preferences.

The three central tools are Vision, Reader and Captions. Vision sends an image to a configured AI provider only after consent and asks for descriptions grounded in visible information. Reader extracts supported document text locally and uses device speech synthesis. Captions starts a browser speech service only after the user activates its microphone control.

Content can move between tools. In a classroom example, a learner can open synthetic science notes, read them aloud, simplify difficult language and request a translation. The original text remains distinct from the generated output.

The frontend is designed for Cloudflare Pages. A separate Worker protects provider keys, validates requests and routes operations to configured Groq, OpenRouter or Gemini models. Uploads are not stored by this API. Third-party services still apply their own retention terms.

We also include a media transcription adapter, a restricted public-page reader and a static HTML audit. The audit explains detectable issues while making clear that automated checks cannot prove accessibility compliance.

This is an implementation build. Compilation passes, but live service configuration and acceptance checks are still pending. We do not claim a certification, perfect transcription or guaranteed image accuracy. Our goal is practical access with transparent limits: a digital world without barriers, built with users in control.

## 18. Five-minute presentation extension

Use the three-minute script, then explain the following during the remaining demonstration time:

- Show the entire notes-to-reading-to-simplification workflow, with the original beside the output. Explain why important translations and descriptions need review.
- Open the privacy information. Ordinary document extraction happens on the device; provider processing needs consent; browser recognition may use its vendor's service.
- Show how microphone state is visible and how conventional controls remain available when voice commands are unsupported.
- Explain fallbacks: a provider failure produces a real error; unsupported web sources can use pasted text; scanned PDFs need OCR; browser speech availability is reported honestly.
- Explain the release work: enable accounts, install provider secrets, complete live keyboard/screen-reader and failure review, then implement persistence and administration before claiming the master specification is complete.

## 19. Evaluator questions and answers

**Is this fully WCAG compliant?** No. WCAG 2.2 AA is the target, and comprehensive validation remains pending.

**Does AI always describe correctly?** No. Output can be wrong, and it must not guide safety-critical decisions.

**What works without AI credentials?** Local document extraction, supported device speech, supported browser live captions, preferences and static HTML review. Some browser speech services require internet.

**Where are uploads stored?** In browser/API request memory; Aurora has no persistent upload store. Provider retention is separate.

**Are the tests proof of live AI success?** No. Only compilation and dependency installation evidence currently exist. Live verification is pending.

**Why multiple providers?** Configurable routing helps tolerate outages, while only operators' verified capability-specific model choices are used.

## 20. Submission checklist

- [ ] Configure keys, models, Firebase providers and domains.
- [ ] Authorise deployment and obtain a verified working URL.
- [ ] Complete the live verification checklist and record evidence.
- [ ] Prepare permissioned images and synthetic media samples.
- [ ] Review captions and translations with competent users.
- [ ] Resolve outstanding accessibility/security defects.
- [ ] Complete remaining required product scope or explicitly narrow the submission claim.
- [ ] Rehearse keyboard-only demonstration and provider-failure fallback.
- [ ] Confirm all submission statements match actual implementation evidence.

## Expanded implementation update

The current build adds signed-in private text/history/preferences, prototype owner-scoped Firestore rules, server-verified admin configuration, queued media processing, local English OCR, reading sections/resume, presets, sanitized axe-core review, guided demo and Screen Assist. Firestore and the Worker/queue/Pages binding are configured. The deployed Worker has no provider secrets, so genuine AI results remain blocked. Native integration across arbitrary apps, comprehensive live verification, full administration/feedback and richer synthetic media demos remain incomplete. The current implementation report supersedes earlier matrix statements about absent persistence or admin code.
