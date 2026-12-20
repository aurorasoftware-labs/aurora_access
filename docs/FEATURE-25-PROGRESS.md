# 25 additions — implementation and verification

All 25 additions are implemented. Each has a dedicated URL; `/tools` lists them. Existing modules retain their own routes. Normal refresh and browser Back/Forward resolve the matching page.

| # | Tool | URL | Behaviour / boundary |
| --- | --- | --- | --- |
| 1 | Live bilingual captions | `/captions/bilingual` | Live browser recognition with optional personal-key translation; consent and cancellation. |
| 2 | Search transcripts | `/transcripts/search` | Timed SRT/VTT import, search and local media seek. |
| 3 | Speaker labels | `/transcripts/speakers` | Manual editable speaker labels and labelled export; no automatic diarization. |
| 4 | Speech vocabulary | `/captions/vocabulary` | Local custom vocabulary; supported browser biasing and Groq transcription prompts. |
| 5 | Caption correction dictionary | `/captions/corrections` | Local literal whole-word corrections for captions and transcription. |
| 6 | Download spoken audio | `/speech/export` | Personal Groq key; English WAV, six voices, maximum 200 characters per request. |
| 7 | Offline OCR languages | `/reader/offline-languages` | Seven on-demand OCR language packs with explicit download/removal controls. |
| 8 | Parallel translated reading | `/reader/parallel` | Aligned source/translated paragraphs and transfer to Reader. |
| 9 | Reading bookmarks | `/reader/bookmarks` | Explicit signed-in private Firestore document/position saves across devices. |
| 10 | Reading ruler | `/reader/focus` | Sentence focus, previous/next, arrow controls and device speech. |
| 11 | Word explanations | `/reader/dictionary` | Select a source word and request a contextual explanation; save explicitly. |
| 12 | Personal glossary | `/reader/glossary` | Local editable glossary with search and validated JSON import/export. |
| 13 | Ask your document | `/study/questions` | Source-grounded questions with server-checked citation quotations. |
| 14 | Study flashcards | `/study/flashcards` | Generate, flip, edit and export source-based study cards. |
| 15 | Comprehension quiz | `/study/quiz` | Multiple-choice questions, scoring, explanations and exports. |
| 16 | Accessible study exports | `/study/export` | Real DOCX with heading styles plus TXT; no tagged-PDF certification claim. |
| 17 | Batch document processing | `/documents/batch` | Up to five local files; extraction or optional per-file personal AI processing. |
| 18 | Compare documents | `/documents/compare` | Editable original, simplified and translated versions side by side. |
| 19 | Keyboard shortcuts | `/settings/shortcuts` | Custom Alt+Shift navigation; typing controls excluded. |
| 20 | Custom voice commands | `/settings/voice-commands` | Custom phrases for allowed routes while voice control is explicitly active. |
| 21 | Single-switch navigation | `/settings/switch-control` | Optional timed scanning with F8/F9 selection and Escape stop. |
| 22 | Browser right-click actions | `/browser/actions` | Packaged extension right-click Read/Simplify/Translate; production origin only. |
| 23 | Audit history and comparison | `/audit/history` | Explicit local audit snapshots, validated import/export and comparison. |
| 24 | Multi-page website audit | `/audit/site` | Up to five public HTTPS pages; static findings, cancellation and export. |
| 25 | Demo budgets and alerts | `/management/budgets` | Server-enforced daily request cap, pause, threshold alerts and audit; verified management role. |

## Verification

- Production build and API type checks pass; 22 focused Vitest checks and 3 central-maintenance checks pass.
- Real browser full reloads displayed the correct heading on all 25 routes; Back/Forward worked.
- A real browser DOCX download was inspected as an OOXML ZIP: source text and Heading1/Heading2 styles were present.
- Live Firebase bookmark checks passed for own-account create/read/delete, cross-account denial and invalid position rejection; disposable accounts were removed. See LIVE-BOOKMARK-EVIDENCE.json.
- The Worker, third D1 migration and Firestore rules are deployed. Public demo status returned 200; unauthenticated budget management returned 401.
- New paid provider, microphone, extension-install and native-distribution acceptance flows were not all repeated. These checks made no paid AI requests. Earlier user-reported live acceptance is separate evidence.

## Owner actions

Merge the review PR to release the frontend. Use personal provider keys for personal AI tools; owner secrets serve preset demos. Activate a verified management role for the intended owner account before budget/allowance management. Browser permissions, extension installation/store publication and Windows signing require their normal owner setup. The daily demo cap counts attempts, not currency; it defaults to 100 shared attempts per UTC day in addition to each network’s 10-attempt allowance.
