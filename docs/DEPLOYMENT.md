# Deployment — Cloudflare Pages + Worker

Preserve the existing `aurora-access` Pages project. Frontend build command: `npm run build`; output: `dist`. The API is a separate Worker named `aurora-access-api`, configured by `wrangler.toml`.

1. Set provider configuration with `npx wrangler secret put PROVIDERS`. Its JSON array uses only the fixed provider names groq, openrouter, gemini, each with key, textModel and optional visionModel. Array order controls fallback. Recommended text order: Groq → OpenRouter → Gemini.
2. Use current provider model catalogues to select IDs. Runtime catalogue lookup verifies availability for configured IDs and checks OpenRouter image modality. For Groq/Gemini, setting visionModel is an operator assertion of image capability; verify it against current provider documentation. There are no guessed default models.
3. Media additionally needs `npx wrangler secret put GROQ_API_KEY` and `npx wrangler secret put GROQ_AUDIO_MODEL`. Select a current speech-to-text model supporting verbose_json.
4. Set ALLOWED_ORIGIN to the exact frontend origin. Preview origins need a separate Worker/environment with the matching origin. The browser origin check is CORS protection, not authentication. Rate limiting is approximate per Cloudflare location, not a global spending limit.
5. Deploy the API only after reviewing its configuration and authorising deployment: `npx wrangler deploy`.
6. Set frontend `VITE_API_URL` to the deployed API origin and Firebase VITE variables, then build and deploy `dist` to the existing Pages project. Include the API origin in public/_headers connect-src before building. No private keys belong in frontend environment variables.
7. Enable Firebase Email/Password and Google sign-in, configure authorised domains (localhost and aurora-access.pages.dev) and confirm email templates. Account creation alone does not enable Firebase Auth providers.
8. Firestore currently denies all reads/writes. Preference sync/history are not yet implemented; do not weaken the rules to make these appear available.

No deployment workflow runs automatically. A production release and live acceptance tests remain pending. Browser-native speech requires HTTPS except local development and may need installed voices or browser vendor services. Account deletion may require recent sign-in.

## Secret JSON shape

PROVIDERS=[{"name":"groq","key":"REPLACE","textModel":"VERIFIED_ID"},{"name":"openrouter","key":"REPLACE","textModel":"VERIFIED_ID","visionModel":"VERIFIED_IMAGE_ID"},{"name":"gemini","key":"REPLACE","textModel":"VERIFIED_ID","visionModel":"VERIFIED_IMAGE_ID"}]

Official references: [Groq](https://console.groq.com/docs/openai), [OpenRouter model catalogue](https://openrouter.ai/docs/api/api-reference/models/get-models), [Gemini compatibility](https://ai.google.dev/gemini-api/docs/openai), [Cloudflare rate limiting](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/).

## Same-origin API option (preferred)

The repository includes a Pages Function at functions/api/[[path]].ts. Bind service `aurora-access-api` under the name `API` in both intended Pages environments, after the Worker exists. Leave VITE_API_URL empty. This keeps frontend API traffic on the Pages origin and avoids an extra CSP destination. A missing binding returns a readable 503 message. This binding has not been created remotely because the API Worker has not been deployed yet.

Firebase Auth configuration deployment reported successful through the integration. Verify the enabled providers, OAuth consent/domain configuration and the full account lifecycle during live verification.
