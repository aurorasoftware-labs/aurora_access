# Installing AI keys — do this now

The deployed Worker currently has no provider secrets. Local/native reading and OCR can work independently, but genuine AI descriptions, transformations and uploaded-media transcription cannot be verified until credentials are installed.

## Dashboard option

Open Cloudflare → Workers & Pages → aurora-access-api → Settings → Variables and Secrets. Add these as **secrets**, then save/deploy the configuration:

- PROVIDERS: a JSON array in your desired fallback order. Each entry has name (groq/openrouter/gemini), key, textModel and optional visionModel. Use verified model IDs from that provider's current catalogue. Set visionModel only for a model that accepts images.
- GROQ_API_KEY: your Groq key, for audio transcription.
- GROQ_AUDIO_MODEL: a verified current Groq speech-to-text model supporting verbose_json segment output.

PROVIDERS example structure (replace every placeholder):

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

Omit an unconfigured provider or unsupported visionModel field. Do not place these values in VITE variables, GitHub files, issues, PR comments or chat. Firebase's public web configuration is separate from these private provider keys.

## CLI helper option

Authenticate Wrangler to the intended Cloudflare account. Set process environment variables for provider API keys and your chosen TEXT_MODEL/VISION_MODEL IDs, plus GROQ_AUDIO_MODEL. Run `node scripts/configure-providers.mjs` from the workspace. The helper checks configured model IDs against current provider catalogues and installs secrets without printing their values. For Groq/Gemini image capability, also verify current provider documentation; their compatibility catalogues do not provide a uniform modality schema.

After installation, open Service status, then test Vision, Simplify, Translate and Media on the supplied synthetic samples. A configured flag alone is not proof that a provider call succeeds.
