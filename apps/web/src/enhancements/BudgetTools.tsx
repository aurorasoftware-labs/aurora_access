import { useEffect, useRef, useState } from "react";
import { auth } from "../auth";
type Budget = {
  settings: { dailyLimit: number; alertPercent: number; paused: number };
  used: number;
  day: string;
  resetsAt: string;
  alerts: { day: string; used: number; dailyLimit: number; at: string }[];
  scope: string;
};
export default function BudgetTools() {
  const [data, setData] = useState<Budget | null>(null);
  const [limit, setLimit] = useState(100);
  const [percent, setPercent] = useState(80);
  const [paused, setPaused] = useState(false);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [notify, setNotify] = useState(false);
  const seen = useRef(new Set<string>());
  async function call(save = false, preserveForm = false) {
    setBusy(true);
    try {
      if (!auth?.currentUser)
        throw Error("Sign in with your demo-manager or administrator account.");
      const token = await auth.currentUser.getIdToken(save || data===null);
      const response = await fetch("/api/admin/budget", {
        method: save ? "POST" : "GET",
        headers: {
          Authorization: "Bearer " + token,
          "Content-Type": "application/json",
        },
        body: save
          ? JSON.stringify({ dailyLimit: limit, alertPercent: percent, paused })
          : undefined,
      });
      const result = await response.json();
      if (!response.ok) throw Error(result.error);
      setData(result);
      if (!preserveForm || save) {
        setLimit(result.settings.dailyLimit);
        setPercent(result.settings.alertPercent);
        setPaused(Boolean(result.settings.paused));
      }
      for (const alert of result.alerts) {
        if (
          notify &&
          !seen.current.has(alert.day) &&
          Notification.permission === "granted"
        )
          new Notification("Aurora demo usage alert", {
            body: `${alert.used} of ${alert.dailyLimit} requests used on ${alert.day}.`,
          });
        seen.current.add(alert.day);
      }
      setStatus(
        save ? "Demo request budget saved." : "Current request budget loaded.",
      );
    } catch (error) {
      setStatus((error as Error).message);
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    void call();
  }, []);
  const refreshRef = useRef(() => {
    void call(false, true);
  });
  refreshRef.current = () => {
    void call(false, true);
  };
  useEffect(() => {
    if (!notify) return;
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") refreshRef.current();
    }, 30000);
    return () => clearInterval(timer);
  }, [notify]);
  return (
    <section className="panel">
      <p>
        Set a hard daily request cap across all demo users, in addition to each
        network’s allowance. A default cap of 100 attempts protects the owner’s
        keys. The day resets at midnight UTC; changing this cap does not erase
        today’s used count.
      </p>
      <button disabled={busy} onClick={() => call()}>
        Refresh budget and alerts
      </button>
      {data && (
        <>
          <p role="status">
            Today ({data.day}): {data.used}/{data.settings.dailyLimit} requests
            used. Resets {data.resetsAt}.
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void call(true);
            }}
          >
            <label>
              Daily request limit
              <input
                type="number"
                min={0}
                max={100000}
                step={1}
                value={limit}
                onChange={(e) => setLimit(e.target.valueAsNumber)}
                required
              />
            </label>
            <label>
              Alert at percentage
              <input
                type="number"
                min={1}
                max={100}
                value={percent}
                onChange={(e) => setPercent(e.target.valueAsNumber)}
                required
              />
            </label>
            <label>
              <input
                type="checkbox"
                checked={paused}
                onChange={(e) => setPaused(e.target.checked)}
              />
              Pause all owner-key demo processing
            </label>
            <button disabled={busy}>Save global demo budget</button>
          </form>
          <h2>Usage alerts</h2>
          {data.alerts.length ? (
            <ul>
              {data.alerts.map((alert) => (
                <li key={alert.day}>
                  {alert.day}: {alert.used}/{alert.dailyLimit} requests ·{" "}
                  {alert.at}
                </li>
              ))}
            </ul>
          ) : (
            <p>No threshold alerts yet.</p>
          )}
          <p>{data.scope}</p>
          <button
            onClick={async () => {
              if (!("Notification" in window)) {
                setStatus("Browser notifications are unavailable.");
                return;
              }
              const permission = await Notification.requestPermission();
              setNotify(permission === "granted");
              setStatus(
                permission === "granted"
                  ? "Notifications enabled for new alerts while this management page is open."
                  : "Notifications were not enabled.",
              );
            }}
          >
            Enable browser alerts on this device
          </button>
        </>
      )}
      <p role="status">{status}</p>
    </section>
  );
}
