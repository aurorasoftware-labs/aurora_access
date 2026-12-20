import { readLocal } from "../advanced/local";
import { useEffect, useRef, useState } from "react";
import { PersonalKeyHint, usePersonalProviders } from "../PersonalProviders";
export function Consent({
  value,
  onChange,
}: {
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <>
      <PersonalKeyHint />
      <label className="consent">
        <input
          type="checkbox"
          checked={value}
          onChange={(e) => onChange(e.target.checked)}
        />
        Send the selected content to my configured AI providers. Provider
        charges and retention terms apply.
      </label>
    </>
  );
}
export function downloadData(
  data: Blob | string,
  name: string,
  type = "text/plain",
) {
  const url = URL.createObjectURL(
    data instanceof Blob ? data : new Blob([data], { type }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function useAI() {
  const { providers } = usePersonalProviders();
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  async function generate(
    text: string,
    format = "rewrite",
    extra: Record<string, unknown> = {},
  ) {
    if (!providers.some((p) => p.key))
      throw Error("Add your personal API key in settings first.");
    if (!text.trim() || text.length > 40000)
      throw Error("Choose 1–40,000 source characters.");
    setBusy(true);
    setStatus("Processing with your connection…");
    controller.current = new AbortController();
    try {
      const response = await fetch("/api/process", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.current.signal,
        body: JSON.stringify({
          operation: "simplify",
          text,
          mode: "Simple",
          format,
          language: "English",
          consent: true,
          providers: providers.filter((p) => p.key),
          ...(extra.operation === "translate"
            ? { terminology: readLocal("translation-glossary", []) }
            : {}),
          ...extra,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw Error(data.error || "Processing failed");
      setStatus(`Result from ${data.provider}. Review for accuracy.`);
      return data.text as string;
    } finally {
      setBusy(false);
    }
  }
  return {
    generate,
    busy,
    status,
    setStatus,
    cancel: () => controller.current?.abort(),
  };
}
export type TextProps = {
  text: string;
  setText: (v: string) => void;
  transfer: (text: string, to: string) => void;
};
