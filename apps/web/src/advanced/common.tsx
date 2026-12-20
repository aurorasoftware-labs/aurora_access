import {
  useAI,
  Consent,
  downloadData,
  type TextProps,
} from "../enhancements/common";
import { useState } from "react";
import { useMessage } from "./local";
export function Source({
  text,
  setText,
}: {
  text: string;
  setText: (s: string) => void;
}) {
  return (
    <label>
      Source text
      <textarea
        maxLength={40000}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
    </label>
  );
}
export function Export({
  value,
  name = "aurora-data.json",
}: {
  value: unknown;
  name?: string;
}) {
  return (
    <button
      onClick={() =>
        downloadData(JSON.stringify(value, null, 2), name, "application/json")
      }
    >
      Export JSON
    </button>
  );
}
export function Import({ onData }: { onData: (v: unknown) => void }) {
  const m = useMessage();
  return (
    <>
      <label>
        Import JSON
        <input
          type="file"
          accept=".json"
          onChange={(e) =>
            void m.run(async () => {
              const f = e.target.files?.[0];
              if (!f) return;
              if (f.size > 1500000) throw Error("Use a file up to 1.5 MB.");
              onData(JSON.parse(await f.text()));
            })
          }
        />
      </label>
      <p role="status">{m.message}</p>
    </>
  );
}
export function AIAction({
  text,
  format,
  onResult,
  extra = {},
  label = "Generate",
}: {
  text: string;
  format: string;
  onResult: (s: string) => void;
  extra?: Record<string, unknown>;
  label?: string;
}) {
  const ai = useAI();
  const [consent, setConsent] = useState(false);
  return (
    <>
      <Consent value={consent} onChange={setConsent} />
      <button
        disabled={!text.trim() || !consent || ai.busy}
        onClick={async () => {
          try {
            onResult(await ai.generate(text, format, extra));
          } catch (e) {
            ai.setStatus((e as Error).message);
          }
        }}
      >
        {ai.busy ? "Processing…" : label}
      </button>
      {ai.busy && <button onClick={ai.cancel}>Cancel</button>}
      <p role="status">{ai.status}</p>
    </>
  );
}
export type AdvancedProps = TextProps & { path: string };
