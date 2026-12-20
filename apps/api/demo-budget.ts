import { z } from "zod";
import { boundedBody } from "./body";
import type { DemoQuotaEnv } from "./demo-quota";
export async function publicDemoBudget(env: DemoQuotaEnv) {
  if (!env.DEMO_DB) throw Error("Demo budget storage unavailable");
  const day = new Date().toISOString().slice(0, 10);
  const row = await env.DEMO_DB.prepare(
    "SELECT s.dailyLimit,s.paused,COALESCE(d.used,0) AS used FROM demo_budget_settings s LEFT JOIN demo_budget_days d ON d.day=? WHERE s.id=1",
  )
    .bind(day)
    .first<{ dailyLimit: number; paused: number; used: number }>();
  if (!row) throw Error("Demo budget is not configured");
  return {
    available: !row.paused && row.used < row.dailyLimit,
    resetsAt: new Date(Date.parse(day + "T00:00:00Z") + 86400000).toISOString(),
  };
}
export async function manageBudget(
  req: Request,
  env: DemoQuotaEnv,
  actor: string,
) {
  if (!env.DEMO_DB)
    return Response.json(
      { error: "Demo budget storage unavailable" },
      { status: 503 },
    );
  const db = env.DEMO_DB;
  if (req.method === "POST") {
    let raw;
    try {
      raw = JSON.parse(new TextDecoder().decode(await boundedBody(req, 1000)));
    } catch {
      return Response.json(
        { error: "Invalid budget request" },
        { status: 400 },
      );
    }
    const input = z
      .object({
        dailyLimit: z.number().int().min(0).max(100000),
        alertPercent: z.number().int().min(1).max(100),
        paused: z.boolean(),
      })
      .strict()
      .safeParse(raw);
    if (!input.success)
      return Response.json(
        {
          error:
            "Use an integer daily limit from 0–100,000 and alert percentage from 1–100.",
        },
        { status: 400 },
      );
    const { dailyLimit, alertPercent, paused } = input.data;
    const at = new Date().toISOString();
    await db.batch([
      db
        .prepare(
          "UPDATE demo_budget_settings SET dailyLimit=?,alertPercent=?,paused=?,updatedAt=?,actor=? WHERE id=1",
        )
        .bind(dailyLimit, alertPercent, Number(paused), at, actor),
      db
        .prepare(
          "INSERT INTO demo_budget_audit(actor,dailyLimit,alertPercent,paused,at) VALUES(?,?,?,?,?)",
        )
        .bind(actor, dailyLimit, alertPercent, Number(paused), at),
    ]);
  } else if (req.method !== "GET")
    return Response.json({ error: "Method not allowed" }, { status: 405 });
  const day = new Date().toISOString().slice(0, 10);
  const rows = await db.batch<Record<string, unknown>>([
    db.prepare(
      "SELECT dailyLimit,alertPercent,paused,updatedAt FROM demo_budget_settings WHERE id=1",
    ),
    db.prepare("SELECT used FROM demo_budget_days WHERE day=?").bind(day),
    db.prepare(
      "SELECT day,used,dailyLimit,at FROM demo_budget_alerts ORDER BY day DESC LIMIT 30",
    ),
  ]);
  return Response.json({
    settings: rows[0].results[0],
    used: Number(rows[1].results[0]?.used || 0),
    day,
    alerts: rows[2].results,
    resetsAt: new Date(Date.parse(day + "T00:00:00Z") + 86400000).toISOString(),
    scope:
      "Daily request budget across all networks; these are request counts, not provider billing totals.",
  });
}
