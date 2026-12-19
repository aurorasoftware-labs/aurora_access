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
