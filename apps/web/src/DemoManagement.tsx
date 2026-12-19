import { useEffect, useState } from "react";
import { auth } from "./auth";
type Allowance = {
  id: string;
  remaining: number;
  used: number;
  updatedAt: string;
};
export default function DemoManagement() {
  const [rows, setRows] = useState<Allowance[]>([]);
  const [id, setId] = useState("");
  const [remaining, setRemaining] = useState(10);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  async function call(save = false, lookup = false) {
    setBusy(true);
    try {
      if (!auth?.currentUser)
        throw Error("Sign in with your administrator account.");
      const token = await auth.currentUser.getIdToken(true);
      const response = await fetch(
        "/api/admin/demo" +
          (lookup ? "?id=" + encodeURIComponent(id.trim()) : ""),
        {
          method: save ? "POST" : "GET",
          headers: {
            Authorization: "Bearer " + token,
            "Content-Type": "application/json",
          },
          body: save ? JSON.stringify({ id: id.trim(), remaining }) : undefined,
        },
      );
      const data = await response.json();
      if (!response.ok) throw Error(data.error);
      setRows(data.allowances);
      setStatus(
        save
          ? `Allowance set to ${remaining} remaining uses.`
          : "Demo allowances loaded.",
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
  return (
    <section className="panel" aria-labelledby="demo-management-heading">
      <h2 id="demo-management-heading">Demo usage management</h2>
      <p>
        A server-verified demo manager or administrator role is required to view
        and change allowances.
      </p>
      <p>
        New visitors get 10 live AI attempts per network. Set any existing
        access ID to a custom number of remaining uses. This replaces its
        balance; it does not add to it. Zero blocks further demo requests.
      </p>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void call(true);
        }}
      >
        <label>
          Demo access ID
          <input
            value={id}
            onChange={(e) => setId(e.target.value)}
            placeholder="demo_…"
            required
            pattern="demo_[a-f0-9]{32}"
          />
        </label>
        <label>
          Remaining uses
          <input
            type="number"
            value={remaining}
            onChange={(e) => setRemaining(e.target.valueAsNumber)}
            min={0}
            max={100000}
            step={1}
            required
          />
        </label>
        <div className="actions">
          <button type="submit" className="primary" disabled={busy}>
            Set remaining uses
          </button>
          <button
            type="button"
            disabled={busy || !id.trim()}
            onClick={() => void call(false, true)}
          >
            Find access ID
          </button>
          <button type="button" disabled={busy} onClick={() => void call()}>
            Refresh recent allowances
          </button>
        </div>
      </form>
      <p role="status">{status}</p>
      <p>
        Latest 100 allowances. Choose one below or paste the access ID received
        on WhatsApp.
      </p>
      <ul className="demo-allowances">
        {rows.map((row) => (
          <li key={row.id}>
            <button
              disabled={busy}
              onClick={() => {
                setId(row.id);
                setRemaining(row.remaining);
              }}
            >
              {row.id} · {row.remaining} remaining · {row.used} attempts used
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
