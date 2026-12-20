import { useWorkbench } from "../finish/state";
import { useState } from "react";
import { Source, Export, type AdvancedProps } from "./common";
import { useLocal, useMessage, localKey } from "./local";
import { estimateUsage, redactText } from "./core";
import { usePersonalProviders } from "../PersonalProviders";
import { useFeatures } from "../enhancements/state";
import { accountExport, cloud } from "./cloud";
import { downloadData } from "../enhancements/common";
export default function Privacy({
  path,
  text,
  setText,
  transfer,
}: AdvancedProps) {
  const [names, setNames] = useState("");
  const [redacted, setRedacted] = useState("");
  const [inputRate, setInputRate] = useState(0);
  const [outputRate, setOutputRate] = useState(0);
  const [files, setFiles] = useState(1);
  const [outTokens, setOutTokens] = useState(2000);
  const [history, setHistory] = useState(
    localStorage.getItem("aurora.history") === "enabled",
  );
  const [sessionOnly, saveSessionOnly] = useLocal("session-only", false);
  const { setProviders } = usePersonalProviders();
  const { setTimeline, setStudy } = useFeatures();
  const m = useMessage();
  const { clear } = useWorkbench();
  if (path === "/privacy/redact")
    return (
      <section className="panel">
        <Source text={text} setText={setText} />
        <label>
          Additional exact names or phrases to remove (one per line)
          <textarea
            value={names}
            onChange={(e) => setNames(e.target.value)}
            maxLength={4000}
          />
        </label>
        <button
          onClick={() => setRedacted(redactText(text, names.split("\n")))}
        >
          Preview redaction locally
        </button>
        <p>
          Finds common email/phone patterns and your exact phrases. It cannot
          guarantee removal of every sensitive detail. Review and edit before
          sending anything.
        </p>
        <label>
          Editable redacted text
          <textarea
            value={redacted}
            onChange={(e) => setRedacted(e.target.value)}
          />
        </label>
        <button
          disabled={!redacted}
          onClick={() => transfer(redacted, "simplify")}
        >
          Use reviewed text in Simplify
        </button>
        <button
          disabled={!redacted}
          onClick={() => downloadData(redacted, "redacted.txt")}
        >
          Download redacted text
        </button>
      </section>
    );
  if (path === "/usage/estimate") {
    const est = estimateUsage(text.length, files, outTokens);
    return (
      <section className="panel">
        <Source text={text} setText={setText} />
        <label>
          Number of documents / requests
          <input
            type="number"
            min={1}
            max={5}
            value={files}
            onChange={(e) =>
              setFiles(Math.max(1, Math.min(5, +e.target.value)))
            }
          />
        </label>
        <label>
          Maximum output tokens per request
          <input
            type="number"
            min={1}
            max={2000}
            value={outTokens}
            onChange={(e) =>
              setOutTokens(Math.max(1, Math.min(2000, +e.target.value)))
            }
          />
        </label>
        <label>
          Your provider input price per million tokens
          <input
            type="number"
            min={0}
            step="0.01"
            value={inputRate}
            onChange={(e) => setInputRate(Math.max(0, +e.target.value))}
          />
        </label>
        <label>
          Output price per million tokens (same currency)
          <input
            type="number"
            min={0}
            step="0.01"
            value={outputRate}
            onChange={(e) => setOutputRate(Math.max(0, +e.target.value))}
          />
        </label>
        <p>
          Approximate input: {est.inputTokens} tokens total, output allowance:{" "}
          {est.outputTokens} tokens, {est.calls} primary requests.
        </p>
        <p>
          Calculated amount:{" "}
          {(
            (est.inputTokens * inputRate + est.outputTokens * outputRate) /
            1000000
          ).toFixed(6)}{" "}
          in your entered currency.
        </p>
        <p>
          Text approximation uses 3 characters per token and is less reliable
          across languages. Include all batch text in the source box. Model
          catalogue calls, retries, fallback, audio and images are excluded.
          This is an estimate, not a billing limit. Verify prices with your
          provider.
        </p>
      </section>
    );
  }
  if (path === "/account/export")
    return (
      <section className="panel">
        <p>
          Downloads your account profile, cloud preferences, saved content,
          bookmarks, feedback, history and posted feature suggestions. Provider
          keys are never included. Device-only collections can be exported
          separately below.
        </p>
        <button
          onClick={() =>
            m.run(async () => {
              downloadData(
                JSON.stringify(await accountExport(), null, 2),
                "aurora-account.json",
                "application/json",
              );
              m.setMessage("Account export downloaded. Keep it private.");
            })
          }
        >
          Download my cloud account data
        </button>
        <button
          onClick={() =>
            m.run(() => {
              const values: Record<string, unknown> = {};
              for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i)!;
                if (key.startsWith(localKey(""))) {
                  try {
                    values[key.slice(localKey("").length)] = JSON.parse(
                      localStorage.getItem(key)!,
                    );
                  } catch {}
                }
              }
              downloadData(
                JSON.stringify({ version: 1, values }, null, 2),
                "aurora-device-data.json",
                "application/json",
              );
            })
          }
        >
          Export my device collections
        </button>
        <p role="status">{m.message}</p>
      </section>
    );
  return (
    <section className="panel">
      <label>
        <input
          type="checkbox"
          checked={history}
          onChange={(e) => {
            setHistory(e.target.checked);
            localStorage.setItem(
              "aurora.history",
              e.target.checked ? "enabled" : "disabled",
            );
          }}
        />
        Keep account tool history (names and times only)
      </label>
      <label>
        <input
          type="checkbox"
          checked={sessionOnly}
          onChange={(e) => saveSessionOnly(e.target.checked)}
        />
        Clear optional device collections when this tab session ends
      </label>
      <p>
        Session cleanup runs when Aurora is next opened and notices a new
        session. Browser crashes and shared browser sessions can delay cleanup.
        Use the clear button before leaving a shared device.
      </p>
      <button
        onClick={() => {
          setProviders([]);
          m.setMessage("Personal API keys cleared from memory.");
        }}
      >
        Clear my API keys
      </button>
      <button
        onClick={() => {
          setText("");
          setTimeline({ text: "", segments: [] });
          setStudy({});
          clear();
          m.setMessage("Workspace source, transcript and study state cleared.");
        }}
      >
        Clear workspace content
      </button>
      <button
        onClick={() =>
          m.run(() => {
            if (
              !confirm(
                "Remove your optional local collections, offline documents, annotations and study history from this device?",
              )
            )
              return;
            const keys = Object.keys(localStorage).filter((k) =>
              k.startsWith(localKey("")),
            );
            keys.forEach((k) => localStorage.removeItem(k));
            location.reload();
          })
        }
      >
        Remove my optional device data
      </button>
      <button
        onClick={() =>
          m.run(async () => {
            if (
              !confirm(
                "Delete your cloud tool history? Saved documents remain.",
              )
            )
              return;
            const { sdk, db, uid } = await cloud();
            while (true) {
              const records = await sdk.getDocs(
                sdk.query(
                  sdk.collection(db, "users", uid, "history"),
                  sdk.limit(100),
                ),
              );
              if (records.empty) break;
              const batch = sdk.writeBatch(db);
              records.docs.forEach((d) => batch.delete(d.ref));
              await batch.commit();
            }
            m.setMessage("Cloud tool history cleared.");
          })
        }
      >
        Clear cloud tool history
      </button>
      <p role="status">{m.message}</p>
    </section>
  );
}
