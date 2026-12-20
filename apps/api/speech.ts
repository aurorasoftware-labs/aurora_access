import { z } from "zod";
import { boundedBody } from "./body";
import { verifyModel } from "./providers";
const speech = z
  .object({
    text: z.string().trim().min(1).max(200),
    key: z.string().min(1).max(512),
    voice: z
      .enum(["autumn", "diana", "hannah", "austin", "daniel", "troy"])
      .default("troy"),
    consent: z.literal(true),
  })
  .strict();
export async function speechExport(
  req: Request,
  fetcher: typeof fetch = fetch,
) {
  const input = speech.safeParse(
    JSON.parse(new TextDecoder().decode(await boundedBody(req, 3000))),
  );
  if (!input.success)
    return Response.json(
      {
        error:
          "Use up to 200 English characters, your Groq key, an available voice and explicit consent.",
      },
      { status: 400 },
    );
  const { text, key, voice } = input.data;
  const model = "canopylabs/orpheus-v1-english";
  await verifyModel(
    { name: "groq", key, textModel: model },
    model,
    false,
    fetcher,
  );
  const result = await fetcher("https://api.groq.com/openai/v1/audio/speech", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + key,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ model, input: text, voice, response_format: "wav" }),
    signal: AbortSignal.timeout(60000),
  });
  if (!result.ok)
    throw Error(
      "Speech generation failed. Check your Groq model access and allowance.",
    );
  const reader = result.body?.getReader();
  if (!reader) throw Error("Empty speech response");
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > 10 * 1024 * 1024) {
      await reader.cancel();
      throw Error("Generated audio exceeded the download limit.");
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.length;
  }
  if (
    new TextDecoder().decode(bytes.slice(0, 4)) !== "RIFF" ||
    new TextDecoder().decode(bytes.slice(8, 12)) !== "WAVE"
  )
    throw Error("Provider did not return a valid WAV file.");
  return new Response(bytes, {
    headers: {
      "Content-Type": "audio/wav",
      "Content-Disposition": "attachment; filename=aurora-speech.wav",
      "Cache-Control": "no-store",
    },
  });
}
