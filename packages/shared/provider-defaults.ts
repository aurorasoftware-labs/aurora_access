// Verified against official provider docs/catalogues on 2026-12-19.
export const providerDefaults = {
  groq: { textModel: "openai/gpt-oss-20b", visionModel: "qwen/qwen3.8-27b" },
  openrouter: {
    textModel: "meta-llama/llama-4-scout",
    visionModel: "meta-llama/llama-4-scout",
  },
  gemini: { textModel: "gemini-3.8-flash", visionModel: "gemini-3.8-flash" },
};
export const audioDefault = "whisper-large-v3-turbo";
