export type Provider = {
  name: "groq" | "openrouter" | "gemini";
  key: string;
  textModel?: string;
  visionModel?: string;
};
const bases = {
  groq: "https://api.groq.com/openai/v1",
  openrouter: "https://openrouter.ai/api/v1",
  gemini: "https://generativelanguage.googleapis.com/v1beta/openai",
};
const verified = new Map<string, number>();
export function endpoint(p: Provider) {
  return bases[p.name];
}
export async function verifyModel(
  p: Provider,
  model: string,
  vision: boolean,
  fetcher: typeof fetch,
) {
  const key = p.name + model + (vision ? "vision" : "text");
  if ((verified.get(key) ?? 0) > Date.now()) return;
  const base = endpoint(p);
  if (!base) throw Error("Unsupported provider");
  const r = await fetcher(base + "/models", {
    headers: { Authorization: `Bearer ${p.key}` },
    signal: AbortSignal.timeout(10000),
  });
  if (!r.ok) throw Error("Model catalogue unavailable");
  const data = (await r.json()) as {
    data?: { id: string; architecture?: { input_modalities?: string[] } }[];
  };
  const entry = data.data?.find((m) => m.id === model);
  if (!entry) throw Error("Configured model is not available");
  if (
    vision &&
    p.name === "openrouter" &&
    !entry.architecture?.input_modalities?.includes("image")
  )
    throw Error("Model does not accept images");
  verified.set(key, Date.now() + 300000);
}
export async function completionFetch(
  url: string,
  init: RequestInit,
  fetcher: typeof fetch,
) {
  let response: Response | undefined;
  for (let attempt = 0; attempt < 2; attempt++) {
    response = await fetcher(url, {
      ...init,
      signal: AbortSignal.timeout(25000),
    });
    if (response.status !== 429 && response.status < 500) return response;
    if (attempt === 1) return response;
    const wait = Math.min(
      2000,
      Math.max(500, Number(response.headers.get("Retry-After")) * 1000 || 500),
    );
    await response.body?.cancel();
    await new Promise((resolve) => setTimeout(resolve, wait));
  }
  return response!;
}
