import { verifyModel } from "./providers";
export async function transcribe(
  req: Request,
  env: { GROQ_API_KEY?: string; GROQ_AUDIO_MODEL?: string },
  options: { personal?: boolean } = {},
) {
  const reader = req.body?.getReader();
  if (!reader) throw Error("Missing media");
  let size = 0;
  const parts: Uint8Array[] = [];
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > 21 * 1024 * 1024) {
      await reader.cancel();
      throw Error("File exceeds 20 MB.");
    }
    parts.push(value);
  }
  const data = await new Response(new Blob(parts as BlobPart[]), {
    headers: { "Content-Type": req.headers.get("Content-Type") || "" },
  }).formData();
  const key = options.personal ? data.get("providerKey") : env.GROQ_API_KEY;
  const model = options.personal
    ? data.get("audioModel")
    : env.GROQ_AUDIO_MODEL;
  if (
    typeof key !== "string" ||
    !key ||
    key.length > 512 ||
    typeof model !== "string" ||
    !model ||
    model.length > 150
  )
    throw Error(
      options.personal
        ? "Add your own Groq key and transcription model first."
        : "Demo transcription is not configured.",
    );
  const file = data.get("file");
  if (
    data.get("consent") !== "true" ||
    !(file instanceof File) ||
    file.size > 20 * 1024 * 1024 ||
    ![
      "audio/mpeg",
      "audio/wav",
      "audio/x-wav",
      "audio/mp4",
      "audio/x-m4a",
      "audio/webm",
      "video/webm",
      "video/mp4",
    ].includes(file.type)
  )
    throw Error("Invalid media or missing consent.");
  const output = new FormData();
  output.append("file", file, "media." + (file.name.split(".").pop() || "bin"));
  await verifyModel(
    { name: "groq", key, textModel: model },
    model,
    false,
    fetch,
  );
  output.append("model", model);
  const vocabulary = data.get("vocabulary");
  if (typeof vocabulary === "string" && vocabulary.trim())
    output.append("prompt", vocabulary.slice(0, 1000));
  output.append("response_format", "verbose_json");
  output.append("timestamp_granularities[]", "segment");
  const r = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}` },
    body: output,
    signal: AbortSignal.timeout(90000),
  });
  if (!r.ok)
    throw Error("Transcription unavailable. Retry or use a different format.");
  const result = (await r.json()) as {
    text?: string;
    duration?: number;
    segments?: { start: number; end: number; text: string }[];
  };
  if (typeof result.text !== "string" || (result.duration ?? 0) > 600)
    throw Error("Invalid response or media exceeds 10 minutes.");
  return {
    text: result.text,
    segments: (result.segments ?? []).filter(
      (s) =>
        Number.isFinite(s.start) &&
        Number.isFinite(s.end) &&
        s.end > s.start &&
        typeof s.text === "string",
    ),
  };
}
