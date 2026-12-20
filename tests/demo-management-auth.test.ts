import { expect, test, vi, beforeEach } from "vitest";
import type { D1Database } from "@cloudflare/workers-types";
const verifier = vi.hoisted(() => ({ verify: vi.fn() }));
vi.mock("jose", () => ({
  createRemoteJWKSet: () => ({}),
  jwtVerify: verifier.verify,
}));
import { admin } from "../apps/api/admin";
const env = {
  FIREBASE_PROJECT_ID: "synthetic-project",
  DEMO_DB: {
    prepare: () => ({ all: async () => ({ results: [] }), bind(){return this;} }),
    batch: async () => [
      { results: [{ dailyLimit: 100, alertPercent: 80, paused: 0 }] },
      { results: [] },
      { results: [] },
    ],
  } as unknown as D1Database,
};
const request = (path: string) =>
  new Request("https://example.test" + path, {
    headers: { Authorization: "Bearer synthetic-verified-token" },
  });
beforeEach(() => {
  verifier.verify.mockReset();
});
test("demo manager can view allowances but cannot change system configuration", async () => {
  verifier.verify.mockResolvedValue({
    payload: { sub: "synthetic-manager", demoManager: true },
  });
  expect((await admin(request("/api/admin/demo"), env)).status).toBe(200);
  expect((await admin(request("/api/admin/budget"), env)).status).toBe(200);
  expect((await admin(request("/api/admin"), env)).status).toBe(403);
  expect((await admin(request("/api/admin/users"), env)).status).toBe(403);
});
test("ordinary signed-in accounts cannot manage allowances", async () => {
  verifier.verify.mockResolvedValue({
    payload: { sub: "synthetic-user", email_verified: true },
  });
  expect((await admin(request("/api/admin/demo"), env)).status).toBe(403);
});
test("failed token verification denies management access", async () => {
  verifier.verify.mockImplementation(() => {
    throw Error("Invalid token");
  });
  expect((await admin(request("/api/admin/demo"), env)).status).toBe(403);
});
