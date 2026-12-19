import type { KV } from "./admin";
export function monitoredFetch(state?: KV): typeof fetch {
  return async (input, init) => {
    const raw = input instanceof Request ? input.url : String(input);
    const host = new URL(raw).hostname;
    const name =
      host === "api.groq.com"
        ? "groq"
        : host === "openrouter.ai"
          ? "openrouter"
          : host === "generativelanguage.googleapis.com"
            ? "gemini"
            : "other";
    const start = Date.now();
    async function record(status: number, tokens = 0) {
      if (!state) return;
      try {
        const key = "provider:" + name;
        const stats = JSON.parse((await state.get(key)) || "{}");
        stats.requests = (stats.requests || 0) + 1;
        stats.errors =
          (stats.errors || 0) + (status === 0 || status >= 400 ? 1 : 0);
        stats.rateLimits = (stats.rateLimits || 0) + (status === 429 ? 1 : 0);
        stats.tokens =
          (stats.tokens || 0) + (Number.isFinite(tokens) ? tokens : 0);
        stats.lastStatus = status;
        stats.lastLatencyMs = Date.now() - start;
        stats.lastCheckedAt = new Date().toISOString();
        await state.put(key, JSON.stringify(stats));
      } catch {
        /* Monitoring failures must not discard a valid provider response. */
      }
    }
    try {
      const response = await fetch(input, init);
      let tokens = 0;
      if (response.ok && raw.endsWith("/chat/completions"))
        try {
          const data = (await response.clone().json()) as {
            usage?: { total_tokens?: number };
          };
          tokens = data.usage?.total_tokens || 0;
        } catch {}
      await record(response.status, tokens);
      return response;
    } catch (e) {
      await record(0);
      throw e;
    }
  };
}
