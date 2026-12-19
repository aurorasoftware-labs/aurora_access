import { afterEach, expect, test } from "vitest";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import type { D1Database } from "@cloudflare/workers-types";
import {
  demoIdentity,
  demoQuota,
  reserveDemo,
  manageDemo,
  type DemoQuotaEnv,
} from "../apps/api/demo-quota";
import api from "../apps/api";
const databases: DatabaseSync[] = [];
afterEach(() => {
  for (const db of databases.splice(0)) db.close();
});
function environment() {
  const db = new DatabaseSync(":memory:");
  databases.push(db);
  db.exec(
    readFileSync(
      new URL("../migrations/0001_demo_quota.sql", import.meta.url),
      "utf8",
    ),
  );
  function prepare(sql: string, values: unknown[] = []) {
    return {
      bind: (...args: unknown[]) => prepare(sql, args),
      all: async () => ({ results: db.prepare(sql).all(...(values as [])) }),
      execute: () => ({ results: db.prepare(sql).all(...(values as [])) }),
    };
  }
  const binding = {
    prepare,
    batch: async (queries: ReturnType<typeof prepare>[]) => {
      db.exec("BEGIN");
      try {
        const results = queries.map((query) => query.execute());
        db.exec("COMMIT");
        return results;
      } catch (error) {
        db.exec("ROLLBACK");
        throw error;
      }
    },
  } as unknown as D1Database;
  return {
    db,
    env: {
      DEMO_DB: binding,
      DEMO_ID_SECRET: "synthetic-secret-for-isolated-checks",
    } satisfies DemoQuotaEnv,
  };
}
const id = "demo_" + "a".repeat(32);
test("initial allowance persists and concurrent reservations stop at exactly ten", async () => {
  const { env } = environment();
  expect((await demoQuota(env, id)).remaining).toBe(10);
  const attempts = await Promise.all(
    Array.from({ length: 40 }, () => reserveDemo(env, id)),
  );
  expect(attempts.filter((attempt) => attempt.allowed)).toHaveLength(10);
  expect(await demoQuota(env, id)).toMatchObject({ remaining: 0, used: 10 });
  expect((await reserveDemo(env, id)).allowed).toBe(false);
});
test("custom reset replaces balance, is audited, and zero blocks usage", async () => {
  const { env, db } = environment();
  await reserveDemo(env, id);
  const reset = (remaining: number) =>
    manageDemo(
      new Request("https://example.test/api/admin/demo", {
        method: "POST",
        body: JSON.stringify({ id, remaining }),
      }),
      env,
      "synthetic-admin",
    );
  expect((await reset(17)).status).toBe(200);
  expect(await demoQuota(env, id)).toMatchObject({ remaining: 17, used: 1 });
  expect((await reset(-1)).status).toBe(400);
  expect((await reset(1.5)).status).toBe(400);
  expect((await reset(100001)).status).toBe(400);
  expect((await reset(0)).status).toBe(200);
  expect((await reserveDemo(env, id)).allowed).toBe(false);
  expect(
    db.prepare("SELECT COUNT(*) AS count FROM demo_quota_audit").get()?.count,
  ).toBe(2);
});
test("network identity survives reload and never stores raw IP", async () => {
  const { env, db } = environment();
  const request = () =>
    new Request("https://example.test/api/demo", {
      headers: { "CF-Connecting-IP": "198.51.100.7" },
    });
  const first = await demoIdentity(request(), env);
  expect(first).toMatch(/^demo_[a-f0-9]{32}$/);
  expect(await demoIdentity(request(), env)).toBe(first);
  await reserveDemo(env, first);
  expect(
    JSON.stringify(db.prepare("SELECT * FROM demo_quotas").all()),
  ).not.toContain("198.51.100.7");
});
test("API blocks exhaustion and unauthenticated management without invoking providers", async () => {
  const { env } = environment();
  const runtime = {
    ...env,
    ALLOWED_ORIGIN: "https://aurora-access.pages.dev",
    FIREBASE_PROJECT_ID: "synthetic-project",
    RATE_LIMITER: { limit: async () => ({ success: true }) },
    DEMO_LIMITER: { limit: async () => ({ success: true }) },
  };
  const request = (path: string, body?: unknown) =>
    new Request("https://example.test" + path, {
      method: body ? "POST" : "GET",
      headers: {
        Origin: runtime.ALLOWED_ORIGIN,
        "CF-Connecting-IP": "198.51.100.8",
        "Content-Type": "application/json",
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  const networkId = await demoIdentity(request("/api/demo/quota"), env);
  expect(
    (
      await api.fetch(
        request("/api/demo", { sample: "summary", consent: true }),
        runtime,
      )
    ).status,
  ).toBe(503);
  expect((await demoQuota(env, networkId)).remaining).toBe(10);
  expect(
    (
      await api.fetch(
        request("/api/demo", {
          sample: "summary",
          consent: true,
          text: "custom text",
        }),
        runtime,
      )
    ).status,
  ).toBe(400);
  expect((await demoQuota(env, networkId)).remaining).toBe(10);
  await Promise.all(
    Array.from({ length: 10 }, () => reserveDemo(env, networkId)),
  );
  const blocked = await api.fetch(
    request("/api/demo", { sample: "summary", consent: true }),
    runtime,
  );
  expect(blocked.status).toBe(403);
  const body = (await blocked.json()) as {
    code: string;
    quota: { remaining: number; contact: string };
  };
  expect(body.code).toBe("DEMO_EXHAUSTED");
  expect(body.quota.remaining).toBe(0);
  expect(body.quota.contact).toContain("https://wa.me/919892758104?text=");
  expect((await api.fetch(request("/api/admin/demo"), runtime)).status).toBe(
    401,
  );
});
