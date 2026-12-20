import { importPKCS8, SignJWT } from "jose";
import { z } from "zod";
export interface FirebaseMetricsEnv {
  FIREBASE_PROJECT_ID?: string;
  FIREBASE_METRICS_SERVICE_ACCOUNT?: string;
}
const tokens = new Map<string, { token: string; expires: number }>();
export async function firebaseUserCount(
  env: FirebaseMetricsEnv,
  fetcher: typeof fetch = fetch,
) {
  if (!env.FIREBASE_METRICS_SERVICE_ACCOUNT || !env.FIREBASE_PROJECT_ID)
    return {
      configured: false,
      message:
        "Connect a read-only Firebase metrics service account to enable the project-wide user count.",
    };
  const service = z
    .object({
      project_id: z.string(),
      client_email: z.string().email(),
      private_key: z.string().min(100),
    })
    .parse(JSON.parse(env.FIREBASE_METRICS_SERVICE_ACCOUNT));
  if (
    service.project_id !== env.FIREBASE_PROJECT_ID ||
    !service.client_email.endsWith(".iam.gserviceaccount.com")
  )
    throw Error("Firebase metrics project configuration does not match.");
  const cached = tokens.get(service.client_email);
  let token = cached && cached.expires > Date.now() ? cached.token : "";
  if (!token) {
    const key = await importPKCS8(service.private_key, "RS256");
    const assertion = await new SignJWT({
      scope: "https://www.googleapis.com/auth/identitytoolkit",
    })
      .setProtectedHeader({ alg: "RS256" })
      .setIssuer(service.client_email)
      .setAudience("https://oauth2.googleapis.com/token")
      .setIssuedAt()
      .setExpirationTime("1h")
      .sign(key);
    const response = await fetcher("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
        assertion,
      }),
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) throw Error("Firebase metrics authorization failed.");
    const data = z
      .object({ access_token: z.string() })
      .parse(await response.json());
    token = data.access_token;
    tokens.set(service.client_email, { token, expires: Date.now() + 3500000 });
  }
  let count = 0,
    next = "";
  for (let page = 0; page < 10; page++) {
    const url = new URL(
      `https://identitytoolkit.googleapis.com/v1/projects/${encodeURIComponent(env.FIREBASE_PROJECT_ID)}/accounts:batchGet`,
    );
    url.searchParams.set("maxResults", "1000");
    url.searchParams.set("fields", "users(localId),nextPageToken");
    if (next) url.searchParams.set("nextPageToken", next);
    const response = await fetcher(url, {
      headers: { Authorization: "Bearer " + token },
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok)
      throw Error(
        "Firebase user count is unavailable. Check the read-only metrics permission.",
      );
    const data = z
      .object({
        users: z.array(z.object({ localId: z.string() })).default([]),
        nextPageToken: z.string().optional(),
      })
      .parse(await response.json());
    count += data.users.length;
    next = data.nextPageToken || "";
    if (!next) break;
  }
  return {
    configured: true,
    count,
    complete: !next,
    at: new Date().toISOString(),
    scope: next
      ? "At least this many accounts; the bounded 10,000-account scan was reached."
      : "Firebase Authentication accounts; no user details returned.",
  };
}
