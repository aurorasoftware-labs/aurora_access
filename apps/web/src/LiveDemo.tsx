import { useEffect, useRef, useState } from "react";
type Quota = { id: string; remaining: number; contact: string };
export default function LiveDemo() {
  const [dailyBlocked, setDailyBlocked] = useState(false);
  const [quota, setQuota] = useState<Quota | null>(null);
  const [sample, setSample] = useState("vision");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState("");
  const [status, setStatus] = useState("");
  const abort = useRef<AbortController | null>(null);
  useEffect(() => () => abort.current?.abort(), []);
  async function refreshQuota() {
    try {
      const response = await fetch("/api/demo/quota");
      const data = await response.json();
      if (!response.ok) throw Error(data.error);
      setQuota(data.quota);
      setDailyBlocked(data.budget?.available === false);
    } catch {
      setStatus(
        "Demo allowance could not be loaded. Please refresh the allowance to try again.",
      );
    }
  }
  useEffect(() => {
    void refreshQuota();
  }, []);
  async function run() {
    if (!quota || quota.remaining <= 0) return;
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
      if (data.quota) setQuota(data.quota);
      if (data.code === "DEMO_DAILY_CAP") setDailyBlocked(true);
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
      <p role="status">
        {quota
          ? `${quota.remaining} demo uses remaining`
          : "Loading demo allowance…"}
      </p>
      {quota && (
        <p className="demo-access-id">
          Demo access ID: <code>{quota.id}</code>
        </p>
      )}
      {dailyBlocked && (
        <p role="status">
          The shared daily demo budget is paused or exhausted. Individual
          allowances are preserved. Refresh after the UTC day resets or the
          owner changes its budget.
        </p>
      )}
      {quota?.remaining === 0 && (
        <div className="panel">
          <h3>Your demo allowance is finished</h3>
          <p>
            Message +91 98927 58104 on WhatsApp to request more usage. Include
            your demo access ID so we can update your allowance.
          </p>
          <a
            className="button primary"
            href={quota.contact}
            target="_blank"
            rel="noreferrer"
          >
            Request more usage on WhatsApp
          </a>
        </div>
      )}
      <button onClick={() => void refreshQuota()} disabled={busy}>
        Refresh allowance
      </button>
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
        <button
          className="primary"
          disabled={
            !consent || busy || !quota || quota.remaining === 0 || dailyBlocked
          }
          onClick={run}
        >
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
        Includes 10 live AI attempts per network, shared across the preset
        examples. Reloading or signing in does not reset this allowance. Each
        submitted provider attempt counts, including provider errors or
        cancellation. Invalid samples and missing provider configuration do not
        count. Also limited to three demo requests per minute. Results are never
        pre-filled or simulated. If the owner’s keys are not configured, a real
        configuration error is shown.
      </p>
    </section>
  );
}
