import { queueObservation } from "./operational";
import type { DemoQuotaEnv } from "./demo-quota";
import { protect, unprotect } from "./job-credentials";
import { boundedBody } from "./body";
import { transcribe } from "./media";
import type { KV } from "./admin";
export interface JobEnv extends DemoQuotaEnv {
  STATE?: KV;
  MEDIA_QUEUE?: { send(value: unknown): Promise<void> };
  GROQ_API_KEY?: string;
  JOB_CREDENTIAL_KEY?: string;
  GROQ_AUDIO_MODEL?: string;
}
type Job = {
  status: string;
  token: string;
  createdAt: number;
  filename?: string;
  vocabulary?: string;
  type?: string;
  bytes?: string;
  credentials?: { iv: string; data: string };
  result?: unknown;
  error?: string;
};
export async function jobs(req: Request, env: JobEnv) {
  if (!env.STATE || !env.MEDIA_QUEUE)
    return Response.json(
      { error: "Background media processing is not configured." },
      { status: 503 },
    );
  const url = new URL(req.url);
  if (req.method === "POST") {
    const body = await boundedBody(req, 11 * 1024 * 1024);
    const data = await new Response(body as BodyInit, {
      headers: { "Content-Type": req.headers.get("Content-Type") || "" },
    }).formData();
    if (!env.JOB_CREDENTIAL_KEY)
      return Response.json(
        {
          error:
            "Encrypted background-job credentials are not configured. Use direct processing.",
        },
        { status: 503 },
      );
    const key = data.get("providerKey"),
      model = data.get("audioModel");
    if (
      data.get("credentialConsent") !== "true" ||
      typeof key !== "string" ||
      !key ||
      key.length > 512 ||
      typeof model !== "string" ||
      !model ||
      model.length > 150
    )
      return Response.json(
        {
          error:
            "Your Groq key, model and explicit temporary-credential consent are required.",
        },
        { status: 400 },
      );
    const credentials = await protect(
      JSON.stringify({ key, model }),
      env.JOB_CREDENTIAL_KEY,
    );
    const file = data.get("file");
    if (
      data.get("consent") !== "true" ||
      !(file instanceof File) ||
      file.size > 10 * 1024 * 1024 ||
      ![
        "audio/mpeg",
        "audio/wav",
        "audio/x-wav",
        "audio/mp4",
        "audio/webm",
        "video/webm",
        "video/mp4",
      ].includes(file.type)
    )
      return Response.json(
        {
          error: "Provide supported media up to 10 MB and processing consent.",
        },
        { status: 400 },
      );
    const id = crypto.randomUUID(),
      token = crypto.randomUUID() + crypto.randomUUID();
    const bytes = new Uint8Array(await file.arrayBuffer());
    let binary = "";
    for (let i = 0; i < bytes.length; i += 8192)
      binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
    const job: Job = {
      credentials,
      status: "queued",
      token,
      createdAt: Date.now(),
      vocabulary: String(data.get("vocabulary") || "").slice(0, 1000),
      filename: "media." + (file.name.split(".").pop() || "bin"),
      type: file.type,
      bytes: btoa(binary),
    };
    await env.STATE.put("job:" + id, JSON.stringify(job), {
      expirationTtl: 1800,
    });
    await queueObservation(env, id, "queued", job.createdAt);
    try {
      await env.MEDIA_QUEUE.send({ id });
    } catch {
      await env.STATE.delete("job:" + id);
      await queueObservation(env, id, "failed", job.createdAt);
      return Response.json(
        { error: "The queue could not accept the job. Please try again." },
        { status: 503 },
      );
    }
    return Response.json(
      { id, token, status: "queued", expiresIn: 1800 },
      { status: 202 },
    );
  }
  const id = url.searchParams.get("id");
  if (!id || !/^[a-f0-9-]{36}$/.test(id))
    return Response.json({ error: "Invalid job ID." }, { status: 400 });
  const raw = await env.STATE.get("job:" + id);
  if (!raw)
    return Response.json(
      { error: "Job expired or does not exist." },
      { status: 404 },
    );
  const job: Job = JSON.parse(raw);
  if (req.headers.get("X-Job-Token") !== job.token)
    return Response.json({ error: "Job access denied." }, { status: 403 });
  if (req.method === "DELETE") {
    await env.STATE.put(
      "job:" + id,
      JSON.stringify({
        status: "cancelled",
        token: job.token,
        createdAt: job.createdAt,
      }),
      { expirationTtl: 1800 },
    );
    await queueObservation(env, id, "cancelled", job.createdAt);
    return Response.json({ status: "cancelled" });
  }
  return Response.json({
    status: job.status,
    result: job.result,
    error: job.error,
  });
}
export async function consume(
  batch: {
    messages: {
      body: { id: string };
      ack(): void;
      retry(): void;
      attempts: number;
    }[];
  },
  env: JobEnv,
) {
  if (!env.STATE) return;
  for (const msg of batch.messages) {
    const key = "job:" + msg.body.id;
    const raw = await env.STATE.get(key);
    if (!raw) {
      msg.ack();
      continue;
    }
    const job: Job = JSON.parse(raw);
    if (job.status !== "queued" || !job.bytes) {
      msg.ack();
      continue;
    }
    try {
      await queueObservation(env, msg.body.id, "processing", job.createdAt);
      const data = new FormData();
      const bytes = Uint8Array.from(atob(job.bytes), (c) => c.charCodeAt(0));
      data.append("file", new File([bytes], job.filename!, { type: job.type }));
      data.append("consent", "true");
      data.append("vocabulary", job.vocabulary || "");
      if (!job.credentials || !env.JOB_CREDENTIAL_KEY)
        throw Error("Job credentials unavailable.");
      const personal = JSON.parse(
        await unprotect(job.credentials, env.JOB_CREDENTIAL_KEY),
      );
      const result = await transcribe(
        new Request("https://local/transcribe", { method: "POST", body: data }),
        {
          ...env,
          GROQ_API_KEY: personal.key,
          GROQ_AUDIO_MODEL: personal.model,
        },
      );
      const latest = JSON.parse((await env.STATE.get(key)) || "{}");
      if (latest.status !== "cancelled")
        await env.STATE.put(
          key,
          JSON.stringify({
            status: "complete",
            token: job.token,
            createdAt: job.createdAt,
            result,
          }),
          { expirationTtl: 1800 },
        );
      await queueObservation(
        env,
        msg.body.id,
        latest.status === "cancelled" ? "cancelled" : "complete",
        job.createdAt,
      );
      msg.ack();
    } catch {
      if (msg.attempts < 3) {
        await queueObservation(env, msg.body.id, "queued", job.createdAt);
        msg.retry();
        continue;
      }
      await env.STATE.put(
        key,
        JSON.stringify({
          status: "failed",
          token: job.token,
          createdAt: job.createdAt,
          error:
            "Transcription failed after bounded retries. Retry the upload.",
        }),
        { expirationTtl: 1800 },
      );
      await queueObservation(env, msg.body.id, "failed", job.createdAt);
      msg.ack();
    }
  }
}
