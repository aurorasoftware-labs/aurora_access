# Add only your API keys

Models are already preconfigured in Aurora Access. You do not need to enter model IDs or a PROVIDERS JSON value for the standard setup.

Cloudflare → Workers & Pages → **aurora-access-api** → Settings → Variables and Secrets → Add → **Secret**.

| Secret name | Value you supply |
|---|---|
| GROQ_API_KEY | Your Groq key |
| OPENROUTER_API_KEY | Your OpenRouter key |
| GEMINI_API_KEY | Your Gemini key |

Select **Deploy** after adding them. Use the API Worker, not Pages frontend/VITE variables. The same GROQ_API_KEY is automatically reused for the demo's speech transcription.

## Preconfigured models

Verified against official documentation/catalogue on 2026-12-19:

| Provider | Text | Vision |
|---|---|---|
| Groq | openai/gpt-oss-20b | qwen/qwen3.8-27b |
| OpenRouter | meta-llama/llama-4-scout | meta-llama/llama-4-scout |
| Gemini | gemini-3.8-flash | gemini-3.8-flash |

Groq transcription: whisper-large-v3-turbo.

References: https://console.groq.com/docs/models, https://console.groq.com/docs/vision, https://console.groq.com/docs/speech-to-text, https://openrouter.ai/meta-llama/llama-4-scout, https://aistudio.google.com/docs/models/gemini-3.8-flash. OpenRouter's public models API confirmed the selected ID and text/image input modalities. Runtime checks still verify model availability using the configured account; account permissions and provider changes may cause an accessible error/fallback. Successful generation has not yet been verified without keys.

## Personal users

Account → Use my own API connections. Model fields are prefilled; users only enter their own key. Advanced model overrides remain possible. Personal keys stay in tab memory and normal requests never fall back to your owner-funded credentials. Background jobs require separate consent for temporary encrypted credential storage.

## Owner-funded login demo

Account → Try demo processes only fixed synthetic examples using your Worker secrets. No account or personal key is needed. It rejects arbitrary content and has a separate demo rate limiter. Missing/failed provider configuration is reported honestly; no successful AI output is simulated.

## Existing setup compatibility

An older PROVIDERS JSON secret and explicit model overrides remain supported. Individual API-key secrets take precedence for their provider. New setups should use only the three key names above. Leave the automatically configured JOB_CREDENTIAL_KEY unchanged while jobs are pending. Do not expose keys in source files, VITE variables, GitHub, PR comments or chat.


## Demo allowance

The preset demo uses your server-held keys, with 10 live AI attempts per network, shared across all presets. Normal personal-key requests are separate. After the allowance is exhausted, the demo offers a WhatsApp draft to +91 98927 58104 requesting more usage and including the access ID.

From **My account → Open management → Demo usage management**, select or paste a visitor's demo access ID and set **Remaining uses** to your chosen number. This replaces the remaining balance; zero blocks usage. The visitor then clicks **Refresh allowance**. Management requires a server-issued Firebase `demoManager: true` or `admin: true` custom claim. Sign in again or reload management after that role is granted. The demo-manager claim only permits demo-balance management, not system configuration.

`DEMO_DB` and `DEMO_ID_SECRET` are already bound to the deployed API Worker. Do not rotate or delete the latter unless deliberately resetting network identities. New environments must apply `migrations/0001_demo_quota.sql`, bind their own D1 database and set a random `DEMO_ID_SECRET` secret before enabling shared-key demos. Quota storage failures block shared-key processing.


## Optional project-wide account metrics

To enable **Management → System administration → Refresh Firebase account count**, set `FIREBASE_METRICS_SERVICE_ACCOUNT` as a Worker secret containing the JSON credential of a service account for the same Firebase project. Grant only the required read-only `firebaseauth.users.get` permission through your approved Google Cloud administration process. This credential is separate from provider keys and is never sent to the browser. Do not paste it into chat or commit it. Without it, the interface reports that the count is unavailable.

For Windows signing, optional GitHub Actions secrets are `WINDOWS_SIGNING_PFX_B64` and `WINDOWS_SIGNING_PASSWORD`. Use an organisation-approved code-signing certificate. Without those secrets, the build remains explicitly NotSigned and still includes a SHA-256 checksum and distribution metadata.

## New audio and budget tools

`/speech/export` uses the visitor's personal Groq key to generate English WAV audio (maximum 200 characters per request). Owner secrets are never used for arbitrary visitor text. Voice choices are preconfigured.

`/management/budgets` lets verified `admin` or `demoManager` accounts set the shared daily request limit, alert percentage and pause state. The deployed default is 100 attempts per UTC day, in addition to 10 attempts per network. Failed provider attempts count after reservation. This is a request cap, not a monetary spending limit. Apply migration `0003_demo_budgets.sql` for new installations. No additional provider secrets are needed.

## First-account setup

New accounts and accounts without a completed setup profile go through `/welcome`. Add Groq/OpenRouter/Gemini keys in the AI connections step; model defaults are already filled. Keys are optional for local tools, remain only in tab memory, and are excluded from profile, cloud preferences and exports. Reloading or changing accounts clears them; re-enter them under account connections when needed. Setup saves display/language/speech/caption preferences and a private name/purpose profile. No credits are spent just by entering a key.

## Final lesson and subtitle tools

`/learn` and `/transcripts/translate` use the existing visitor-supplied personal keys. Each AI step requires an explicit button press and consent. The owner-key demo remains limited to its preset data and existing quotas. No new owner secret is required. Privacy receipts record metadata only for instrumented operations, never provider keys or document text.
