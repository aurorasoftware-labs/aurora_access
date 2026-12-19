import { useEffect, useRef, useState } from "react";
export default function LiveDemo() {
  const [sample, setSample] = useState("vision");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState("");
  const [status, setStatus] = useState("");
  const abort = useRef<AbortController | null>(null);
  useEffect(() => () => abort.current?.abort(), []);
  async function run() {
    setBusy(true);
    setResult("");
    setStatus("Processing the fixed sample live…");
    abort.current = new AbortController();
    try {
      const response = await fetch("/api/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sample, consent: true, language: "Hindi" }),
        signal: abort.current.signal,
      });
      const data = await response.json();
      if (!response.ok) throw Error(data.error);
      setResult(data.text);
      setStatus(data.source + " Review the result for accuracy.");
    } catch (e) {
      setStatus(
        (e as Error).name === "AbortError"
          ? "Demo request cancelled."
          : (e as Error).message,
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="panel">
      <h2>Try Aurora live—no sign-in or personal key</h2>
      <p>
        This limited demonstration uses the owner’s server-held AI connection
        for fixed synthetic examples. Your personal API keys are not used. It
        does not accept your private content.
      </p>
      <label>
        Choose a live example
        <select
          value={sample}
          disabled={busy}
          onChange={(e) => {
            setSample(e.target.value);
            setResult("");
          }}
        >
          <option value="vision">Describe the sample classroom image</option>
          <option value="simplify">Simplify the science paragraph</option>
          <option value="summary">Summarise the science paragraph</option>
          <option value="translate">Translate the paragraph into Hindi</option>
          <option value="media">
            Transcribe the synthetic speech recording
          </option>
        </select>
      </label>
      {sample === "vision" && (
        <img
          src="/samples/scanned-lesson.png"
          alt="Fixed synthetic classroom page used by the demo"
          style={{ maxWidth: "100%", maxHeight: 230 }}
        />
      )}
      {sample === "media" && (
        <audio
          src="/samples/lesson.wav"
          controls
          aria-label="Fixed synthetic speech used by the live demo"
        />
      )}
      {["simplify", "summary", "translate"].includes(sample) && (
        <blockquote>
          Photosynthesis is the process by which plants convert light energy
          into chemical energy. Chlorophyll absorbs sunlight. Using water and
          carbon dioxide, plants produce glucose and release oxygen.
        </blockquote>
      )}
      <label>
        <input
          type="checkbox"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
        />
        Send this synthetic sample to the owner’s configured providers for live
        processing. Provider retention terms apply.
      </label>
      <div className="actions">
        <button className="primary" disabled={!consent || busy} onClick={run}>
          {busy ? "Processing live…" : "Run live demo"}
        </button>
        {busy && <button onClick={() => abort.current?.abort()}>Cancel</button>}
      </div>
      <p role="status">{status}</p>
      {result && (
        <>
          <h3>AI-generated live result</h3>
          <p className="output">{result}</p>
        </>
      )}
      <p className="muted">
        Limited to three demo requests per minute per IP location. Results are
        never pre-filled or simulated. If the owner’s keys are not configured, a
        real configuration error is shown.
      </p>
    </section>
  );
}
