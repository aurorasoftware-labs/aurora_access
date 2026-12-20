import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useWorkbench } from "./state";
import { allTools, toolTitle } from "./catalog";
import { readLocal, useMessage } from "../advanced/local";
import { listItems } from "../storage";
import { cloudBookmarks } from "../enhancements/cloud";
export type FinishProps = {
  path: string;
  text: string;
  setText: (s: string) => void;
  output: string;
  setOutput: (s: string) => void;
  transfer: (s: string, to: string) => void;
  restore: (v: { source: string; output: string; original: string }) => void;
};
const goals = [
  {
    title: "Understand a lesson",
    detail:
      "Create a readable explanation, optional translation, narration and questions.",
    path: "/learn",
  },
  {
    title: "Read a document",
    detail: "Choose pages or sections, then read at your own pace.",
    path: "/documents/select",
  },
  {
    title: "Follow speech or a recording",
    detail: "Start live captions or open media transcription.",
    path: "/captions",
  },
  {
    title: "Understand an image",
    detail: "Describe a picture, extract text or explain a chart.",
    path: "/vision",
  },
  {
    title: "Check an AI rewrite",
    detail: "Review numbers, names and qualifications against the source.",
    path: "/review/meaning",
  },
  {
    title: "Find saved work",
    detail: "Search through your explicitly saved text.",
    path: "/library/search",
  },
];
export default function HomeTools({ path, transfer, restore }: FinishProps) {
  const { ui, saveUI, recent, results, versions, chooseVersion } =
    useWorkbench();
  const [query, setQuery] = useState("");
  const [matches, setMatches] = useState<
    { id: string; title: string; text: string; origin: string }[]
  >([]);
  const [cloudLoaded, setCloudLoaded] = useState(false);
  const m = useMessage();
  const device = readLocal<{ id: string; title: string; text: string }[]>(
    "documents",
    [],
  );
  const reviews = readLocal<{ due: number }[]>("reviews", []);
  const due = reviews.filter((v) => v.due <= Date.now()).length;
  const filtered = useMemo(
    () =>
      [...device.map((v) => ({ ...v, origin: "Device" })), ...matches].filter(
        (v) =>
          query.trim() &&
          `${v.title} ${v.text}`
            .toLocaleLowerCase()
            .includes(query.trim().toLocaleLowerCase()),
      ),
    [device, matches, query],
  );
  if (path === "/start")
    return (
      <section className="panel">
        <p>
          Choose what you want to do. You can change your mind at any time.
          Local tools work without provider keys; personal AI processing uses
          your own connection.
        </p>
        <div className="feature-directory">
          {goals.map((g) => (
            <Link className="panel feature-link" key={g.path} to={g.path}>
              <h2>{g.title}</h2>
              <p>{g.detail}</p>
            </Link>
          ))}
        </div>
        <Link to="/demo">Try the existing preset demo</Link>
      </section>
    );
  if (path === "/settings/workspace")
    return (
      <section className="panel">
        <p>
          Choose which tools appear in your workspace navigation and directory.
          All direct URLs remain available. Home, Help, settings and the demo
          remain easy to reach.
        </p>
        <label>
          <input
            type="checkbox"
            checked={ui.simple}
            onChange={(e) => saveUI({ ...ui, simple: e.target.checked })}
          />
          Use simplified workspace
        </label>
        <label>
          Find a tool
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <div className="tool-picker">
          {allTools
            .filter(([url, title]) =>
              (url + " " + title).toLowerCase().includes(query.toLowerCase()),
            )
            .map(([url, title]) => (
              <label key={url}>
                <input
                  type="checkbox"
                  checked={ui.chosen.includes(url)}
                  onChange={(e) =>
                    saveUI({
                      ...ui,
                      chosen: e.target.checked
                        ? [...ui.chosen, url]
                        : ui.chosen.filter((v) => v !== url),
                    })
                  }
                />
                {title}
              </label>
            ))}
        </div>
        <button onClick={() => saveUI({ ...ui, simple: false })}>
          Show all tools
        </button>
      </section>
    );
  if (path === "/workspace/history")
    return (
      <section className="panel">
        <p>
          Source edits and AI results are kept only in this tab, up to 30
          snapshots with a bounded memory budget. Typing pauses create
          snapshots. Reloading or changing accounts clears this history.
          Restoring does not repeat AI requests.
        </p>
        {versions.items.map((v, i) => (
          <article className="finding" key={i}>
            <h2>
              {i + 1}. {v.label}
              {i === versions.cursor ? " — current" : ""}
            </h2>
            <p>
              {new Date(v.at).toLocaleTimeString()} · {v.source.length} source
              characters · {v.output.length} output characters
            </p>
            <details>
              <summary>Inspect snapshot</summary>
              <h3>Source</h3>
              <p className="output">{v.source}</p>
              <h3>Output</h3>
              <p className="output">{v.output}</p>
            </details>
            <button
              onClick={() => {
                const selected = chooseVersion(i);
                if (selected) {
                  restore(selected);
                  m.setMessage(
                    "Workspace restored without a provider request.",
                  );
                }
              }}
            >
              Restore version {i + 1}
            </button>
          </article>
        ))}
        <p role="status">{m.message}</p>
      </section>
    );
  if (path === "/library/search")
    return (
      <section className="panel">
        <p>
          Search device documents immediately, or explicitly load your private
          cloud saved text and reading bookmarks. Cloud saved-text search covers
          up to 100 entries; bookmarks cover the latest 50. Queries stay on this
          device.
        </p>
        <label>
          Words or passage to find
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            maxLength={300}
          />
        </label>
        <button
          onClick={() =>
            m.run(async () => {
              const [saved, bookmarks] = await Promise.all([
                listItems("saved"),
                cloudBookmarks("load"),
              ]);
              setMatches([
                ...saved
                  .filter((v) => v.text)
                  .map((v) => ({
                    id: "saved-" + v.id,
                    title: v.title || "Saved document",
                    text: v.text!,
                    origin: "Cloud saved text",
                  })),
                ...bookmarks.map((v) => ({
                  id: "bookmark-" + v.id,
                  title: v.title,
                  text: v.text,
                  origin: "Cloud bookmark",
                })),
              ]);
              setCloudLoaded(true);
              m.setMessage(
                "Private cloud text loaded into this tab for local search.",
              );
            })
          }
        >
          Load my cloud documents for search
        </button>
        <p>
          {filtered.length} matches
          {cloudLoaded
            ? " across device and loaded cloud text"
            : " in device documents"}
        </p>
        {filtered.slice(0, 100).map((v) => {
          const index = v.text.toLowerCase().indexOf(query.toLowerCase());
          return (
            <article key={v.origin + v.id} className="finding">
              <h2>{v.title}</h2>
              <p>{v.origin}</p>
              <p>
                {index < 0
                  ? v.text.slice(0, 200)
                  : v.text.slice(Math.max(0, index - 80), index)}
                {index >= 0 && (
                  <>
                    <mark>{v.text.slice(index, index + query.length)}</mark>
                    {v.text.slice(
                      index + query.length,
                      index + query.length + 120,
                    )}
                  </>
                )}
              </p>
              <button onClick={() => transfer(v.text, "reader")}>
                Open document in Reader
              </button>
            </article>
          );
        })}
        <p role="status">{m.message}</p>
      </section>
    );
  return (
    <>
      <section className="panel">
        <h2>Your next step</h2>
        <Link className="button primary" to="/start">
          Help me choose a tool
        </Link>
        <Link className="button" to="/learn">
          Build an accessible lesson
        </Link>
        <Link className="button" to="/settings/workspace">
          Choose a simpler workspace
        </Link>
      </section>
      <section className="panel">
        <h2>Favourite tools</h2>
        {ui.favourites.length ? (
          ui.favourites.map((p) => (
            <Link className="button" to={p} key={p}>
              {toolTitle(p)}
            </Link>
          ))
        ) : (
          <p>Add favourites from the tool directory to put them here.</p>
        )}
        <Link to="/tools">Browse tools</Link>
      </section>
      <section className="panel">
        <h2>Continue saved work</h2>
        {device
          .slice(-5)
          .reverse()
          .map((d) => (
            <button key={d.id} onClick={() => transfer(d.text, "reader")}>
              {d.title}
            </button>
          ))}
        {!device.length && (
          <p>
            No device documents saved yet. Cloud content is available through
            your private library.
          </p>
        )}
        <Link to="/saved">Open private cloud library</Link>
      </section>
      <section className="panel">
        <h2>Study reviews</h2>
        <p>{due} saved cards due now.</p>
        <Link to="/study/review">Open review deck</Link>
      </section>
      <section className="panel">
        <h2>Recent tools in this tab</h2>
        {recent
          .filter((p) => p !== "/home")
          .map((p) => (
            <Link className="button" to={p} key={p}>
              {toolTitle(p)}
            </Link>
          ))}
        <p>
          {results.length} AI results retained in this tab’s review/history
          tools. No document content is saved automatically.
        </p>
      </section>
    </>
  );
}
