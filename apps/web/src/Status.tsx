import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
export default function Status() {
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const [status, setStatus] = useState("");
  async function refresh() {
    try {
      const r = await fetch("/api/status", { cache: "no-store" });
      if (!r.ok) throw Error("API is unavailable.");
      setData(await r.json());
      setStatus("Checked at " + new Date().toLocaleTimeString());
    } catch (e) {
      setStatus((e as Error).message);
    }
  }
  useEffect(() => {
    void refresh();
  }, []);
  return (
    <>
      <h1>Service status</h1>
      <section className="panel">
        <p>
          Configuration availability is distinct from a successful live provider
          request. Browser speech support varies by device.
        </p>
        <button onClick={refresh}>Refresh status</button>
        <p role="status">{status}</p>
        {data && (
          <dl>
            <dt>Owner-funded demo providers</dt>
            <dd>
              {data.configured
                ? "Configured; live health requires a processing request"
                : "Not configured"}
            </dd>
            <dt>Media transcription</dt>
            <dd>{data.mediaConfigured ? "Configured" : "Not configured"}</dd>
            <dt>Background queue binding</dt>
            <dd>{data.backgroundJobs ? "Connected" : "Unavailable"}</dd>
            <dt>Speech synthesis</dt>
            <dd>
              {"speechSynthesis" in window
                ? "Browser API available"
                : "Browser API unavailable"}
            </dd>
            <dt>Data handling</dt>
            <dd>{String(data.storage)}</dd>
          </dl>
        )}
        <Link className="button" to="/reader">
          Use local Reader
        </Link>
      </section>
    </>
  );
}
