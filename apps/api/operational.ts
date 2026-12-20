import type { DemoQuotaEnv } from "./demo-quota";
export async function queueObservation(
  env: DemoQuotaEnv,
  id: string,
  status: string,
  createdAt: number,
) {
  if (!env.DEMO_DB) return;
  try {
    const now = Date.now();
    await env.DEMO_DB.prepare(
      "INSERT INTO queue_observations (id,status,createdAt,updatedAt,expiresAt) VALUES (?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET status=excluded.status,updatedAt=excluded.updatedAt,expiresAt=excluded.expiresAt",
    )
      .bind(id, status, createdAt, now, now + 1800000)
      .run();
  } catch {
    /* Monitoring must not prevent media processing. */
  }
}
export async function operationalSnapshot(env: DemoQuotaEnv) {
  if (!env.DEMO_DB) return { configured: false };
  const now = Date.now();
  const results = await env.DEMO_DB.batch([
    env.DEMO_DB.prepare(
      "SELECT COUNT(*) AS networks,COALESCE(SUM(used),0) AS attempts,COALESCE(SUM(CASE WHEN remaining=0 THEN 1 ELSE 0 END),0) AS exhausted FROM demo_quotas",
    ),
    env.DEMO_DB.prepare(
      "SELECT status,COUNT(*) AS count,MIN(createdAt) AS oldestCreatedAt FROM queue_observations WHERE expiresAt>? GROUP BY status",
    ).bind(now),
    env.DEMO_DB.prepare(
      "SELECT quotaId,remaining,at FROM demo_quota_audit ORDER BY id DESC LIMIT 20",
    ),
  ]);
  return {
    configured: true,
    at: new Date(now).toISOString(),
    demo: results[0].results[0],
    queue: results[1].results,
    recentAllowanceChanges: results[2].results,
    scope:
      "Demo networks are not unique people. Queue observations are recorded by this release and expire from the current view after 30 minutes; they are not the Cloudflare transport backlog.",
  };
}
