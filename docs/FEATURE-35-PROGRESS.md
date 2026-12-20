# 35 additions and guided account setup

All 35 tools are implemented with their own URLs. `/tools` now lists 60 additional tools across both batches; existing core module routes remain intact.

| # | Feature | Route | Implemented scope |
| --- | --- | --- | --- |
| 1 | Translation terminology | `/translate/glossary` | Local terminology pairs are applied to personal translations; output still needs review. |
| 2 | Offline documents | `/reader/offline` | Explicit device text saves, read/remove/export; requires one online visit to cache tool code. |
| 3 | Spaced repetition | `/study/review` | Device review deck from study cards with Again/Good/Easy due dates and import/export. |
| 4 | Reading goals | `/reader/goals` | Daily word target and explicit completed-passage logs; private device history. |
| 5 | PDF text annotations | `/documents/annotations` | Highlights and editable notes on extracted PDF text; original PDF pages are unchanged. |
| 6 | Source-linked summaries | `/study/linked-summary` | Quotes checked against the source; buttons highlight the supporting passage. Citation support needs human review. |
| 7 | Form field explanations | `/assist/forms` | Plain-language explanations of pasted field labels; no form entry or submission. |
| 8 | Communication board | `/speech/board` | Editable large phrase buttons with device speech, import/export and stop. |
| 9 | Easy Read documents | `/documents/easy-read` | Short-sentence AI draft with editable text and optional local supporting images. Text export does not embed images. |
| 10 | Caption quality review | `/transcripts/quality` | Uncertainty markers and optional imported per-segment confidence; no fabricated confidence or automatic word-level score. |
| 11 | Meeting action items | `/meetings/actions` | Source-based decisions, tasks, explicit owners and deadlines; unspecified details stay unspecified. |
| 12 | Redaction preview | `/privacy/redact` | Local email/phone patterns plus exact custom phrases; editable preview and transfer. Review for missed sensitive details. |
| 13 | Processing estimates | `/usage/estimate` | Approximate text tokens and user-entered pricing; no live tariff lookup, hard billing cap or audio/image estimate. |
| 14 | Recover document batches | `/documents/recovery` | Explicit local source/result checkpoint, resume incomplete files and preserve completed output; keys excluded. Interrupted requests may need a paid retry. |
| 15 | Accessibility profiles | `/settings/profiles` | Named display/speech/caption presets and private account profile editing; keys excluded. |
| 16 | EPUB reader | `/reader/epub` | Unencrypted EPUB spine chapters as safe text, section navigation, device speech and local section bookmark. |
| 17 | DAISY book reader | `/reader/daisy` | Unencrypted DAISY ZIP SMIL text/audio clips and page labels where supplied; included local media only. |
| 18 | Pronunciation dictionary | `/speech/pronunciation` | Literal pronunciation replacements in Reader and new device-speech tools; provider-generated WAV is separate. |
| 19 | Reading-speed practice | `/reader/practice` | Timed reading sessions, adjustable speech rate, pace result and optional self-authored comprehension question. |
| 20 | Math expression reader | `/reader/math` | Linear notation or supported MathML fraction/root/power/subscript structure and speech; does not solve equations. |
| 21 | Table reader | `/reader/tables` | CSV/TSV with quoted fields, semantic headers, keyboard cell navigation and spoken row/column context. |
| 22 | Chart explanations | `/vision/charts` | Personal vision connection explains observed axes, labels and trends; editable result requires review. |
| 23 | Image description editor | `/vision/alt-text` | Personal vision draft, manual editing and explicit reviewed-text export. |
| 24 | Accessible document templates | `/documents/templates` | Notes/letter/assignment Markdown templates and handoff to real structured DOCX export. |
| 25 | Document accessibility checks | `/documents/check` | Local DOCX/PDF/HTML/Markdown structural checks. PDF sampling is limited to 10 pages; no conformance certification. |
| 26 | Reading guide | `/reader/reading-guide` | Adjustable word spacing and optional approximate English syllable groups without changing source text. |
| 27 | Caption presentation window | `/captions/presentation` | Separate same-origin display window, temporary channel, font/background controls, manual text or consented browser captions. |
| 28 | Transcript correction shortcuts | `/transcripts/editor` | Timed transcript edit with Ctrl+Alt+Up/Down and Ctrl+Enter; corrected SRT/JSON export. |
| 29 | Confirm document language | `/translate/detect` | Honest script-based suggestion and explicit source-language confirmation; mixed/Devanagari language ambiguity shown. |
| 30 | Compare provider translations | `/translate/compare` | Separate user-triggered translations from selected personal providers, no fallback per comparison. |
| 31 | Content collections | `/library/collections` | Explicit device documents with editable folders/tags, search, read and validated import/export. |
| 32 | Duplicate detection | `/library/duplicates` | Normalised exact-text duplicate detection for device content and loaded cloud entries; cloud save warns for first 1,000 saved entries. |
| 33 | Export account data | `/account/export` | Own profile/preferences/content/bookmarks/feedback/history/settings/posted requests plus separate device export; no API keys. |
| 34 | Session privacy controls | `/privacy/session` | History opt-in, memory-key/workspace clear, explicit device/cloud-history cleanup and optional next-session device cleanup. |
| 35 | Feature request board | `/community/requests` | Authenticated shared suggestions and vote totals, one vote per UID, explicit post action, admin-only development status. |

## Guided setup

Signed-in users without a completed private profile go to `/welcome`, including new email and Google accounts. Existing accounts without this new profile complete setup once. Steps: profile; text/display; speech/captions; privacy; personal API connections; review. Saving privately stores profile and preferences, while keys remain memory-only. Keys are optional for local tools and clear on reload or account change. A failed cloud save keeps setup incomplete and offers retry. Existing completed users load saved preferences; cached completion permits offline access. Quick setup remains available for guests.

## Verification and limits

- Production build and API type checks pass. 37 focused Vitest checks and 3 central-maintenance checks pass.
- Real browser full reloads displayed every new route heading (35/35). All six setup steps, a 20px setting change and guest completion to `/tools` were verified.
- Real browser checks verified CSV table output, local redaction and text delivery to a separate caption window.
- Live Firebase checks passed for owner profile save/read, cross-account read/write denial, schema rejection of keys, suggestion creation, unauthenticated read denial, non-admin status denial, one vote, duplicate-vote denial, cross-user vote removal denial and own vote removal. Disposable fixtures/accounts were removed. See LIVE-SETUP-EVIDENCE.json.
- EPUB/DAISY archive fixtures, structural checks, MathML, source-position mapping and bounded inputs passed parser/unit checks. The browser file chooser stalled, so file-import UI acceptance is not claimed.
- No paid AI requests were made. New provider output quality, microphone/device speech, all document formats and offline behaviour across browsers still need live acceptance.
- Firestore rules were validated and deployed. They are prototype rules requiring review before broad public rollout. No account received an inferred management role.

Merge the review PR to release the frontend. Provider keys use the existing account/setup controls; no additional owner provider secret is required. Browser microphone/popup/fullscreen support varies. See IMPLEMENTATION.md for existing distribution and owner-role activation items.
