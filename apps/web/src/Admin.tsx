import { useState } from "react";
import { auth } from "./auth";
export default function Admin() {
  const [data, setData] = useState<unknown>(null);
  const [status, setStatus] = useState("");
  const [maintenance, setMaintenance] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  async function call(save = false) {
    try {
      if (!auth?.currentUser)
        throw Error("Sign in with an administrator account.");
      const token = await auth.currentUser.getIdToken();
      const r = await fetch("/api/admin", {
        method: save ? "POST" : "GET",
        headers: {
          Authorization: "Bearer " + token,
          "Content-Type": "application/json",
        },
        body: save ? JSON.stringify({ maintenance, announcement }) : undefined,
      });
      const result = await r.json();
      if (!r.ok) throw Error(result.error);
      setData(result);
      setStatus(
        save ? "Configuration saved." : "Administrator overview loaded.",
      );
    } catch (e) {
      setStatus((e as Error).message);
    }
  }
  return (
    <>
      <h1>Administration</h1>
      <section className="panel">
        <p>
          Server-verified Firebase admin claim required. Private user content is
          not available here.
        </p>
        <button onClick={() => call()}>Load system overview</button>
        <p role="status">{status}</p>
        {data !== null && (
          <>
            <pre className="output">{JSON.stringify(data, null, 2)}</pre>
            <label>
              <input
                type="checkbox"
                checked={maintenance}
                onChange={(e) => setMaintenance(e.target.checked)}
              />{" "}
              Maintenance mode
            </label>
            <label>
              Public announcement
              <input
                value={announcement}
                maxLength={500}
                onChange={(e) => setAnnouncement(e.target.value)}
              />
            </label>
            <button onClick={() => call(true)}>
              Save operational configuration
            </button>
          </>
        )}
      </section>
    </>
  );
}
