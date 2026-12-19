import { useEffect, useState } from "react";
import { auth } from "./auth";
import {
  saveContent,
  listItems,
  removeItem,
  savePreferences,
  loadPreferences,
} from "./storage";
import { defaults } from "../../../packages/shared";
export function SaveButton({ text }: { text: string }) {
  const [status, setStatus] = useState("");
  return (
    <>
      <button
        disabled={!auth?.currentUser || !text}
        onClick={async () => {
          if (
            !window.confirm(
              "Save this text to your private cloud library until you delete it?",
            )
          )
            return;
          try {
            await saveContent(text, text.slice(0, 80));
            setStatus("Saved to your library.");
          } catch (e) {
            setStatus((e as Error).message);
          }
        }}
      >
        Save privately
      </button>
      <span role="status">{status}</span>
    </>
  );
}
export function SyncPreferences({
  prefs,
  setPrefs,
}: {
  prefs: typeof defaults;
  setPrefs: (p: typeof defaults) => void;
}) {
  const [status, setStatus] = useState("");
  async function run(load = false) {
    try {
      if (load) {
        const p = await loadPreferences();
        if (p) setPrefs(p);
        setStatus(
          p ? "Cloud preferences loaded." : "No cloud preferences saved yet.",
        );
      } else {
        await savePreferences(prefs);
        setStatus("Preferences saved to your account.");
      }
    } catch (e) {
      setStatus((e as Error).message);
    }
  }
  return (
    <section className="panel">
      <h2>Cloud preferences</h2>
      <p>
        Signed-in users can explicitly save or load preferences across devices.
        Content is never included.
      </p>
      <div className="actions">
        <button disabled={!auth?.currentUser} onClick={() => run()}>
          Save preferences to account
        </button>
        <button disabled={!auth?.currentUser} onClick={() => run(true)}>
          Load account preferences
        </button>
      </div>
      <p role="status">{status}</p>
    </section>
  );
}
export default function Library({
  kind,
  transfer,
}: {
  kind: "saved" | "history";
  transfer: (s: string, to: string) => void;
}) {
  const [items, setItems] = useState<Awaited<ReturnType<typeof listItems>>>([]);
  const [status, setStatus] = useState("");
  const [enabled, setEnabled] = useState(
    localStorage.getItem("aurora.history") === "enabled",
  );
  async function refresh() {
    try {
      setItems(await listItems(kind));
      setStatus("Loaded up to 100 entries.");
    } catch (e) {
      setStatus((e as Error).message);
    }
  }
  useEffect(() => {
    void refresh();
  }, [kind]);
  return (
    <>
      <h1>
        {kind === "saved" ? "Your private library" : "Processing history"}
      </h1>
      <section className="panel">
        <p>
          Sign in to access your own entries. Saved text remains until deleted.
          History records tool names and times only, never content.
        </p>
        {kind === "history" && (
          <label>
            <input
              type="checkbox"
              checked={enabled}
              onChange={(e) => {
                setEnabled(e.target.checked);
                localStorage.setItem(
                  "aurora.history",
                  e.target.checked ? "enabled" : "disabled",
                );
              }}
            />{" "}
            Opt in to processing history on this device
          </label>
        )}
        <button onClick={refresh}>Refresh</button>
        <p role="status">{status}</p>
        {items.map((item) => (
          <article className="finding" key={item.id}>
            <h2>{item.title || item.tool}</h2>
            <p>{new Date(item.createdAt).toLocaleString()}</p>
            {item.text && (
              <details>
                <summary>Read saved content</summary>
                <p className="output">{item.text}</p>
              </details>
            )}
            <div className="actions">
              {item.text && (
                <button onClick={() => transfer(item.text!, "reader")}>
                  Open in Reader
                </button>
              )}
              <button
                onClick={async () => {
                  try {
                    await removeItem(kind, item.id);
                    await refresh();
                  } catch (e) {
                    setStatus((e as Error).message);
                  }
                }}
              >
                Delete entry
              </button>
            </div>
          </article>
        ))}
      </section>
    </>
  );
}
