import { ownerProviders, ownerAudio, type OwnerProviderEnv } from "./config";
import { z } from "zod";
import { demoImage, demoAudio } from "./demo-assets";
import { boundedBody } from "./body";
import { transcribe } from "./media";
import type { Provider } from "./providers";
const input = z
  .object({
    sample: z.enum(["vision", "simplify", "translate", "summary", "media"]),
    consent: z.literal(true),
    language: z
      .enum([
        "English",
        "Hindi",
        "Marathi",
        "Gujarati",
        "Tamil",
        "Telugu",
        "Bengali",
      ])
      .default("Hindi"),
  })
  .strict();
const lesson =
  "Photosynthesis is the process by which plants convert light energy into chemical energy. Chlorophyll absorbs sunlight. Using water and carbon dioxide, plants produce glucose and release oxygen.";
export async function demo(
  req: Request,
  env: OwnerProviderEnv,
  process: (
    providers: Provider[],
    input: {
      operation: "vision" | "simplify" | "translate" | "summary";
      text: string;
      image?: string;
      mode: string;
      language: string;
      consent: true;
    },
  ) => Promise<unknown>,
  beforeProcess: () => Promise<Response | null>,
) {
  const parsed = input.safeParse(
    JSON.parse(new TextDecoder().decode(await boundedBody(req, 1000))),
  );
  if (!parsed.success)
    return Response.json(
      {
        error:
          "Choose a fixed demo sample and agree to external processing. Custom content is not accepted by the shared demo.",
      },
      { status: 400 },
    );
  const { sample, language } = parsed.data;
  if (sample === "media") {
    if (!ownerAudio(env).GROQ_API_KEY)
      return Response.json(
        {
          error:
            "The owner has not configured demo transcription yet. Local demo features remain available.",
        },
        { status: 503 },
      );
    const blocked = await beforeProcess();
    if (blocked) return blocked;
    const data = new FormData();
    data.append("consent", "true");
    data.append(
      "file",
      new File(
        [Uint8Array.from(atob(demoAudio), (c) => c.charCodeAt(0))],
        "synthetic-lesson.wav",
        { type: "audio/wav" },
      ),
    );
    const result = await transcribe(
      new Request("https://demo.local/transcribe", {
        method: "POST",
        body: data,
      }),
      ownerAudio(env),
    );
    return Response.json({
      ...result,
      sample,
      source:
        "Live processing of the fixed synthetic speech sample using the owner’s demo connection.",
    });
  }
  if (!ownerProviders(env).length)
    return Response.json(
      {
        error:
          "The owner has not configured demo AI providers yet. Local reading, OCR and static audit demos remain available.",
      },
      { status: 503 },
    );
  const blocked = await beforeProcess();
  if (blocked) return blocked;
  const result = await process(ownerProviders(env), {
    operation: sample,
    text:
      sample === "vision"
        ? "Describe this fixed synthetic classroom page and its visible text."
        : lesson,
    image: sample === "vision" ? demoImage : undefined,
    mode: sample === "vision" ? "Educational description" : "Student-friendly",
    language,
    consent: true,
  });
  return Response.json({
    ...(result as object),
    sample,
    source:
      "Live AI output from a fixed synthetic sample using the owner’s server-held demo connection.",
  });
}
