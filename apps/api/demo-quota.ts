import type { D1Database } from "@cloudflare/workers-types";
import { boundedBody } from "./body";
import { z } from "zod";
export interface DemoQuotaEnv {
  DEMO_DB?: D1Database;
  DEMO_ID_SECRET?: string;
}
export interface DemoQuota {
  id: string;
  remaining: number;
  used: number;
  updatedAt: string;
}
export const demoContact = "https://wa.me/919892758104";
export function quotaDetails(quota: DemoQuota) {
  return {
    ...quota,
    contact:
      demoContact +
      "?text=" +
      encodeURIComponent(
        `Hello, I’ve used my Aurora Access demo allowance. Please allow more usage. My demo access ID is ${quota.id}.`,
      ),
  };
}
export async function demoIdentity(req: Request, env: DemoQuotaEnv) {
  const ip = req.headers.get("CF-Connecting-IP");
  if (!ip || !env.DEMO_ID_SECRET || !env.DEMO_DB)
    throw Error("Demo usage storage is unavailable.");
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(env.DEMO_ID_SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const digest = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode("aurora-demo:v1:" + ip),
  );
  return (
    "demo_" +
    Array.from(new Uint8Array(digest).slice(0, 16), (n) =>
      n.toString(16).padStart(2, "0"),
    ).join("")
  );
}
export async function demoQuota(
  env: DemoQuotaEnv,
  id: string,
): Promise<DemoQuota> {
  if (!env.DEMO_DB) throw Error("Demo usage storage is unavailable.");
  const now = new Date().toISOString();
  const results = await env.DEMO_DB.batch<DemoQuota>([
    env.DEMO_DB.prepare(
      "INSERT OR IGNORE INTO demo_quotas (id, remaining, used, createdAt, updatedAt) VALUES (?, 10, 0, ?, ?)",
    ).bind(id, now, now),
    env.DEMO_DB.prepare(
      "SELECT id, remaining, used, updatedAt FROM demo_quotas WHERE id = ?",
    ).bind(id),
  ]);
  return results[1].results[0];
}
export async function reserveDemo(
  env: DemoQuotaEnv,
  id: string,
): Promise<{ quota: DemoQuota; allowed: boolean }> {
  if (!env.DEMO_DB) throw Error("Demo usage storage is unavailable.");
  const now = new Date().toISOString();
  const results = await env.DEMO_DB.batch<DemoQuota>([
    env.DEMO_DB.prepare(
      "INSERT OR IGNORE INTO demo_quotas (id, remaining, used, createdAt, updatedAt) VALUES (?, 10, 0, ?, ?)",
    ).bind(id, now, now),
    env.DEMO_DB.prepare(
      "UPDATE demo_quotas SET remaining = remaining - 1, used = used + 1, updatedAt = ? WHERE id = ? AND remaining > 0 RETURNING id, remaining, used, updatedAt",
    ).bind(now, id),
    env.DEMO_DB.prepare(
      "SELECT id, remaining, used, updatedAt FROM demo_quotas WHERE id = ?",
    ).bind(id),
  ]);
  return {
    allowed: results[1].results.length === 1,
    quota: results[2].results[0],
  };
}
export async function manageDemo(
  req: Request,
  env: DemoQuotaEnv,
  actor: string,
) {
  if (!env.DEMO_DB)
    return Response.json(
      { error: "Demo usage storage is unavailable." },
      { status: 503 },
    );
  const db = env.DEMO_DB;
  if (req.method === "POST") {
    let body: unknown;
    try {
      body = JSON.parse(new TextDecoder().decode(await boundedBody(req, 500)));
    } catch {
      return Response.json(
        { error: "Enter a valid demo allowance request." },
        { status: 400 },
      );
    }
    const input = z
      .object({
        id: z.string().regex(/^demo_[a-f0-9]{32}$/),
        remaining: z.number().int().min(0).max(100000),
      })
      .strict()
      .safeParse(body);
    if (!input.success)
      return Response.json(
        { error: "Enter a valid demo access ID and 0–100,000 remaining uses." },
        { status: 400 },
      );
    const now = new Date().toISOString();
    const { id, remaining } = input.data;
    const results = await db.batch([
      db
        .prepare(
          "UPDATE demo_quotas SET remaining = ?, updatedAt = ? WHERE id = ? RETURNING id",
        )
        .bind(remaining, now, id),
      db
        .prepare(
          "INSERT INTO demo_quota_audit (quotaId, actor, remaining, at) SELECT id, ?, ?, ? FROM demo_quotas WHERE id = ?",
        )
        .bind(actor, remaining, now, id),
    ]);
    if (!results[0].results.length)
      return Response.json(
        {
          error:
            "Demo access ID not found. Ask the visitor to open the demo first.",
        },
        { status: 404 },
      );
  } else if (req.method !== "GET")
    return Response.json({ error: "Method not allowed." }, { status: 405 });
  const id = new URL(req.url).searchParams.get("id");
  const rows = id
    ? await db
        .prepare(
          "SELECT id, remaining, used, updatedAt FROM demo_quotas WHERE id = ?",
        )
        .bind(id)
        .all()
    : await db
        .prepare(
          "SELECT id, remaining, used, updatedAt FROM demo_quotas ORDER BY updatedAt DESC LIMIT 100",
        )
        .all();
  return Response.json({ allowances: rows.results });
}
