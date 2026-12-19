# API key setup: owner demo versus personal use

## Your owner-funded demo keys — Cloudflare

1. Open https://dash.cloudflare.com and select the correct account.
2. Go to **Workers & Pages → aurora-access-api → Settings → Variables and Secrets → Add**.
3. Select **Secret**, enter the name and value below, and select **Deploy** to apply it.

Add:

- **PROVIDERS** — JSON array for the fixed-sample demo, in fallback order. Each entry contains name (groq/openrouter/gemini), key, textModel and optional visionModel. Use verified current model IDs.
- **GROQ_API_KEY** — your Groq key for the synthetic speech demo.
- **GROQ_AUDIO_MODEL** — your verified current transcription model supporting verbose_json segments.

Example structure — replace placeholders, and omit providers/capabilities you have not configured:

```json
[
  {
    "name": "groq",
    "key": "YOUR_GROQ_KEY",
    "textModel": "VERIFIED_TEXT_MODEL",
    "visionModel": "VERIFIED_IMAGE_MODEL"
  },
  {
    "name": "openrouter",
    "key": "YOUR_OPENROUTER_KEY",
    "textModel": "VERIFIED_TEXT_MODEL",
    "visionModel": "VERIFIED_IMAGE_MODEL"
  },
  {
    "name": "gemini",
    "key": "YOUR_GEMINI_KEY",
    "textModel": "VERIFIED_TEXT_MODEL",
    "visionModel": "VERIFIED_IMAGE_MODEL"
  }
]
```

Set these on the **API Worker**, not Cloudflare Pages VITE build variables. Do not paste real keys into GitHub, source files, issues, PR comments or chat. Firebase's public web configuration is separate.

The Worker also has an automatically generated **JOB_CREDENTIAL_KEY** secret for temporary encryption of opted-in personal background-job credentials. This is not an AI provider key. Preserve it when deploying; do not rotate it while jobs are pending.

Official dashboard instructions: https://developers.cloudflare.com/workers/configuration/secrets/

## Personal users — in the application

Open **Guest workspace / Account → Use my own API connections**. Expand the relevant provider, enter its key and current text/image model IDs, and enter the Groq transcription model if using uploaded audio.

- No account is required for session key entry.
- Personal keys are kept only in React memory and clear on reload or Clear my keys.
- Explicitly requested processing sends them over HTTPS through Aurora's API to that provider. They are not saved in Firestore or browser storage.
- Background media separately requires consent to temporary encrypted credential storage. The job record removes the credential on completion/cancellation; queued credentials expire after 30 minutes. Provider requests already started may continue after cancellation. Direct processing does not store keys.
- Users' normal image/text/screen/media requests never fall back to your owner-funded keys.

## Login-screen demo

The Account screen has **Try demo** and **Continue as guest** controls. Try demo opens fixed synthetic examples for image description, simplification, summary, Hindi translation and speech transcription using your server-held demo keys. It does not use a visitor's personal key.

The demo endpoint rejects arbitrary user content and has a separate three-request-per-minute per-IP/location limit. Results are generated live; no AI success is simulated. If your secrets are missing or fail, the actual accessible error is shown and local Reader/OCR/audit demos remain available.

## CLI alternative for owner secrets

Authenticate Wrangler, set the relevant provider API_KEY and TEXT_MODEL/VISION_MODEL process environment variables plus GROQ_AUDIO_MODEL, then run `node scripts/configure-providers.mjs`. The helper validates catalogue IDs and installs secrets without printing values. Verify Groq/Gemini image modality against current provider documentation as well.
