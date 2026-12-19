import {
  providerDefaults,
  audioDefault,
} from "../../packages/shared/provider-defaults";
import type { Provider } from "./providers";
export type OwnerProviderEnv = {
  PROVIDERS?: string;
  GROQ_API_KEY?: string;
  OPENROUTER_API_KEY?: string;
  GEMINI_API_KEY?: string;
  GROQ_AUDIO_MODEL?: string;
  GROQ_TEXT_MODEL?: string;
  GROQ_VISION_MODEL?: string;
  OPENROUTER_TEXT_MODEL?: string;
  OPENROUTER_VISION_MODEL?: string;
  GEMINI_TEXT_MODEL?: string;
  GEMINI_VISION_MODEL?: string;
};
export function withModelDefaults(p: Provider): Provider {
  return {
    ...p,
    textModel: p.textModel || providerDefaults[p.name].textModel,
    visionModel: p.visionModel || providerDefaults[p.name].visionModel,
  };
}
export function ownerProviders(env: OwnerProviderEnv): Provider[] {
  let legacy: Provider[] = [];
  try {
    legacy = env.PROVIDERS ? JSON.parse(env.PROVIDERS) : [];
  } catch {
    /* Individual secrets remain usable if an old JSON value is malformed. */
  }
  if (!Array.isArray(legacy)) legacy = [];
  return (["groq", "openrouter", "gemini"] as const).flatMap((name) => {
    const prefix = name.toUpperCase();
    const old = legacy.find((p) => p?.name === name);
    const fields = env as Record<string, string | undefined>;
    const key = fields[prefix + "_API_KEY"] || old?.key;
    if (!key) return [];
    return [
      withModelDefaults({
        name,
        key,
        textModel: fields[prefix + "_TEXT_MODEL"] || old?.textModel,
        visionModel: fields[prefix + "_VISION_MODEL"] || old?.visionModel,
      }),
    ];
  });
}
export function ownerAudio(env: OwnerProviderEnv) {
  return {
    GROQ_API_KEY:
      env.GROQ_API_KEY ||
      ownerProviders(env).find((p) => p.name === "groq")?.key,
    GROQ_AUDIO_MODEL: env.GROQ_AUDIO_MODEL || audioDefault,
  };
}
