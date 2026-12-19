export type Segment = { start: number; end: number; text: string };
export function timestamp(seconds: number, vtt = false) {
  const ms = Math.max(0, Math.round(seconds * 1000));
  return `${String(Math.floor(ms / 3600000)).padStart(2, "0")}:${String(Math.floor(ms / 60000) % 60).padStart(2, "0")}:${String(Math.floor(ms / 1000) % 60).padStart(2, "0")}${vtt ? "." : ","}${String(ms % 1000).padStart(3, "0")}`;
}
export function subtitles(segments: Segment[], vtt = false) {
  return (
    (vtt ? "WEBVTT\n\n" : "") +
    segments
      .map(
        (s, i) =>
          `${vtt ? "" : `${i + 1}\n`}${timestamp(s.start, vtt)} --> ${timestamp(s.end, vtt)}\n${s.text.replace(/-->/g, "→")}\n`,
      )
      .join("\n")
  );
}
export function validateFile(
  file: Pick<File, "size" | "type">,
  kind: "image" | "document",
) {
  if (file.size > 5 * 1024 * 1024)
    throw Error("Files must be 5 MB or smaller.");
  if (
    kind === "image" &&
    !["image/png", "image/jpeg", "image/webp"].includes(file.type)
  )
    throw Error("Choose a PNG, JPEG or WebP image.");
}
export const defaults = {
  theme: "light",
  size: 16,
  spacing: 1.65,
  letters: 0,
  motion: true,
  large: false,
  rate: 1,
  language: "en-IN",
  captionSize: 28,
  voice: "",
  font: "system",
  focus: true,
  captionBackground: "black",
};
export function preferences(value: unknown): typeof defaults {
  const v = value as Partial<typeof defaults> | null;
  return {
    ...defaults,
    ...v,
    font: ["system", "serif", "mono"].includes(v?.font ?? "")
      ? v!.font!
      : "system",
    voice: typeof v?.voice === "string" ? v.voice : "",
    focus: typeof v?.focus === "boolean" ? v.focus : true,
    captionBackground: ["black", "navy"].includes(v?.captionBackground ?? "")
      ? v!.captionBackground!
      : "black",
    theme: ["light", "dark", "contrast"].includes(v?.theme ?? "")
      ? (v!.theme ?? defaults.theme)
      : defaults.theme,
    size: Math.min(28, Math.max(14, Number(v?.size) || 16)),
    spacing: Math.min(2.5, Math.max(1.4, Number(v?.spacing) || 1.65)),
    letters: Math.min(3, Math.max(0, Number(v?.letters) || 0)),
    rate: Math.min(2, Math.max(0.5, Number(v?.rate) || 1)),
    captionSize: Math.min(60, Math.max(20, Number(v?.captionSize) || 28)),
  };
}
