import OperationsOverview, { type Operations } from "./OperationsOverview";
import { FeedbackList } from "./Feedback";
import { useState } from "react";
import { auth } from "./auth";
import DemoManagement from "./DemoManagement";
export default function Admin() {
  const [operations, setOperations] = useState<Operations>();
  const [data, setData] = useState<unknown>(null);
  const [status, setStatus] = useState("");
  const [maintenance, setMaintenance] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const [flags, setFlags] = useState<Record<string, boolean>>({
    vision: true,
    simplify: true,
    translate: true,
    media: true,
    web: true,
  });
  const [maxTextChars, setMaxTextChars] = useState(40000);
  async function call(save = false) {
    try {
      if (!auth?.currentUser)
        throw Error("Sign in with an administrator account.");
      const token = await auth.currentUser.getIdToken(true);
      const r = await fetch("/api/admin", {
        method: save ? "POST" : "GET",
        headers: {
          Authorization: "Bearer " + token,
          "Content-Type": "application/json",
        },
        body: save
          ? JSON.stringify({ maintenance, announcement, flags, maxTextChars })
          : undefined,
      });
      const result = await r.json();
      if (!r.ok) throw Error(result.error);
      setData(result);
      setOperations(result.operations);
      setMaintenance(Boolean(result.config?.maintenance));
      setAnnouncement(result.config?.announcement || "");
      setFlags(
        result.config?.flags || {
          vision: true,
          simplify: true,
          translate: true,
          media: true,
          web: true,
        },
      );
      setMaxTextChars(result.config?.maxTextChars || 40000);
      setStatus(
        save ? "Configuration saved." : "Administrator overview loaded.",
      );
    } catch (e) {
      setStatus((e as Error).message);
    }
  }
  return (
    <>
      <h1>Management</h1>
      <DemoManagement />
      <section className="panel">
        <h2>System administration</h2>
        <p>
          Server-verified Firebase admin claim required. Private user content is
          not available here.
        </p>
        <button onClick={() => call()}>Load system overview</button>
        <p role="status">{status}</p>
        {data !== null && (
          <>
            <OperationsOverview snapshot={operations} />
            <FeedbackList admin />
            <fieldset>
              <legend>Feature availability</legend>
              {Object.entries(flags).map(([name, enabled]) => (
                <label key={name}>
                  <input
                    type="checkbox"
                    checked={enabled}
                    onChange={(e) =>
                      setFlags({ ...flags, [name]: e.target.checked })
                    }
                  />
                  {name}
                </label>
              ))}
              <label>
                Maximum text characters
                <input
                  type="number"
                  min="1000"
                  max="40000"
                  step="1000"
                  value={maxTextChars}
                  onChange={(e) => setMaxTextChars(+e.target.value)}
                />
              </label>
            </fieldset>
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
          </>
        )}
      </section>
    </>
  );
}
