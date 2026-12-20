import { useState } from "react";
import { auth } from "./auth";
export interface Operations {
  configured: boolean;
  at?: string;
  demo?: { networks: number; attempts: number; exhausted: number };
  queue?: { status: string; count: number }[];
  recentAllowanceChanges?: { quotaId: string; remaining: number; at: string }[];
  scope?: string;
}
export default function OperationsOverview({
  snapshot,
}: {
  snapshot?: Operations;
}) {
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  async function countUsers() {
    setBusy(true);
    try {
      if (!auth?.currentUser) throw Error("Sign in as an administrator.");
      const token = await auth.currentUser.getIdToken(true);
      const response = await fetch("/api/admin/users", {
        headers: { Authorization: "Bearer " + token },
      });
      const data = await response.json();
      if (!response.ok) throw Error(data.error);
      setStatus(
        data.configured
          ? `${data.complete ? "" : "At least "}${data.count} Firebase accounts · ${data.at}. ${data.scope}`
          : data.message,
      );
    } catch (error) {
      setStatus((error as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="panel">
      <h2>Usage and processing</h2>
      {!snapshot?.configured ? (
        <p>Operational statistics are not configured.</p>
      ) : (
        <>
          <dl className="operations-grid">
            <div>
              <dt>Demo networks</dt>
              <dd>{snapshot.demo?.networks ?? 0}</dd>
            </div>
            <div>
              <dt>Demo attempts used</dt>
              <dd>{snapshot.demo?.attempts ?? 0}</dd>
            </div>
            <div>
              <dt>Exhausted allowances</dt>
              <dd>{snapshot.demo?.exhausted ?? 0}</dd>
            </div>
          </dl>
          <h3>Recent queue states</h3>
          <ul>
            {snapshot.queue?.length ? (
              snapshot.queue.map((item) => (
                <li key={item.status}>
                  {item.status}: {item.count}
                </li>
              ))
            ) : (
              <li>No unexpired job observations.</li>
            )}
          </ul>
          <p>{snapshot.scope}</p>
          <p>Last observed: {snapshot.at}</p>
          <details>
            <summary>Recent allowance changes</summary>
            <ul>
              {snapshot.recentAllowanceChanges?.map((item, i) => (
                <li key={i}>
                  {item.quotaId}: set to {item.remaining} · {item.at}
                </li>
              ))}
            </ul>
          </details>
        </>
      )}
      <h3>Firebase account count</h3>
      <button disabled={busy} onClick={countUsers}>
        {busy ? "Counting accounts…" : "Refresh Firebase account count"}
      </button>
      <p role="status">{status}</p>
    </section>
  );
}
