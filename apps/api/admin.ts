import { boundedBody } from "./body";
import { manageDemo, type DemoQuotaEnv } from "./demo-quota";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { z } from "zod";
export interface KV {
  get(key: string): Promise<string | null>;
  put(
    key: string,
    value: string,
    options?: { expirationTtl: number },
  ): Promise<void>;
  delete(key: string): Promise<void>;
  list(options: {
    prefix: string;
    limit?: number;
  }): Promise<{ keys: { name: string }[] }>;
}
const keys = createRemoteJWKSet(
  new URL(
    "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com",
  ),
);
export async function admin(
  req: Request,
  env: { FIREBASE_PROJECT_ID?: string; STATE?: KV } & DemoQuotaEnv,
) {
  const token = req.headers.get("Authorization")?.replace(/^Bearer /, "");
  if (!token || !env.FIREBASE_PROJECT_ID)
    return new Response(
      JSON.stringify({ error: "Administrator authentication required." }),
      { status: 401 },
    );
  try {
    const { payload } = await jwtVerify(token, keys, {
      issuer: "https://securetoken.google.com/" + env.FIREBASE_PROJECT_ID,
      audience: env.FIREBASE_PROJECT_ID,
      algorithms: ["RS256"],
    });
    const managingDemo = new URL(req.url).pathname === "/api/admin/demo";
    const permitted =
      payload.admin === true || (managingDemo && payload.demoManager === true);
    if (!permitted || !payload.sub)
      return new Response(
        JSON.stringify({
          error: managingDemo
            ? "Demo management role required."
            : "Administrator role required.",
        }),
        { status: 403 },
      );
    if (managingDemo) return await manageDemo(req, env, payload.sub);
    if (!env.STATE)
      return new Response(
        JSON.stringify({ error: "Operational storage is unavailable." }),
        { status: 503 },
      );
    if (req.method === "POST") {
      const body = new TextDecoder().decode(await boundedBody(req, 2000));
      if (body.length > 2000) throw Error("Invalid configuration");
      const config = z
        .object({
          maintenance: z.boolean(),
          announcement: z.string().max(500),
          flags: z
            .record(
              z.enum(["vision", "simplify", "translate", "media", "web"]),
              z.boolean(),
            )
            .optional(),
          maxTextChars: z.number().int().min(1000).max(40000).default(40000),
        })
        .strict()
        .parse(JSON.parse(body));
      await env.STATE.put("config", JSON.stringify(config));
      await env.STATE.put(
        "audit:" + Date.now() + ":" + crypto.randomUUID(),
        JSON.stringify({
          action: "config.updated",
          at: new Date().toISOString(),
          actor: payload.sub,
        }),
        { expirationTtl: 2592000 },
      );
    }
    const providerKeys = await env.STATE.list({
      prefix: "provider:",
      limit: 10,
    });
    const audit = await env.STATE.list({ prefix: "audit:", limit: 50 });
    return Response.json({
      config: JSON.parse((await env.STATE.get("config")) || "{}"),
      providerConfiguration:
        "Keys remain secret; statistics reflect observed requests, not certification of availability.",
      providers: await Promise.all(
        providerKeys.keys.map(async (key) => ({
          name: key.name.slice(9),
          stats: JSON.parse((await env.STATE!.get(key.name)) || "{}"),
        })),
      ),
      metrics: JSON.parse((await env.STATE.get("metrics")) || "{}"),
      audit: await Promise.all(
        audit.keys.map(async (k) =>
          JSON.parse((await env.STATE!.get(k.name)) || "{}"),
        ),
      ),
      limitations: [
        "Metrics are approximate aggregates, not billing counters.",
        "User-count and provider billing metrics require additional account APIs.",
      ],
    });
  } catch {
    return new Response(
      JSON.stringify({ error: "Invalid token or configuration." }),
      { status: 403 },
    );
  }
}
