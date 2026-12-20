import {
  ArrowRight,
  Star,
  Clock3,
  ShieldCheck,
  BookOpen,
  GraduationCap,
  Plus,
  SlidersHorizontal,
} from "lucide-react";
import { ToolBadge, MiniArt, ClarityArt, CardArrow } from "../ui/Visuals";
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
            <Link className="panel goal-card" key={g.path} to={g.path}>
              <ToolBadge path={g.path} />
              <h2>{g.title}</h2>
              <p>{g.detail}</p>
              <span className="inline-action">
                Let's get started <CardArrow />
              </span>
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
    <div className="dashboard">
      <section className="dashboard-hero" aria-labelledby="dashboard-title">
        <div className="dashboard-hero-copy">
          <span className="hero-kicker">
            <span />
            YOUR PERSONAL WORKSPACE
          </span>
          <h1 id="dashboard-title">
            Read. Listen.
            <br />
            <em>Understand.</em>
          </h1>
          <p>
            More ways to connect with the world.
            <br />
            One space that works at your pace.
          </p>
          <div className="hero-actions">
            <Link className="button primary" to="/start">
              Find my next step <ArrowRight size={18} />
            </Link>
            <Link className="hero-text-link" to="/demo">
              Explore the demo <ArrowUpRightIcon />
            </Link>
          </div>
          <div className="hero-footnote">
            <ShieldCheck size={15} />
            Your content. Your choice. Your control.
          </div>
        </div>
        <ClarityArt />
      </section>
      <section className="dashboard-section" aria-labelledby="start-heading">
        <div className="section-intro">
          <div>
            <span className="eyebrow">A GOOD PLACE TO START</span>
            <h2 id="start-heading">What would you like to do?</h2>
          </div>
          <Link to="/tools" className="inline-action">
            All tools <ArrowRight size={17} />
          </Link>
        </div>
        <div className="quick-tool-grid">
          {[
            {
              path: "/reader",
              title: "Give words a voice",
              description: "Read documents aloud, at your pace.",
              kind: "read" as const,
            },
            {
              path: "/captions",
              title: "Catch every word",
              description: "Bring conversations into view.",
              kind: "listen" as const,
            },
            {
              path: "/vision",
              title: "See the bigger picture",
              description: "Turn images into understanding.",
              kind: "see" as const,
            },
          ].map((t, i) => (
            <Link
              className={"quick-tool quick-tool-" + i}
              to={t.path}
              key={t.path}
            >
              <div className="quick-tool-top">
                <ToolBadge path={t.path} />
                <span className="quick-arrow">
                  <CardArrow />
                </span>
              </div>
              <MiniArt kind={t.kind} />
              <div className="quick-tool-copy">
                <span className="eyebrow">
                  {["READ & FOCUS", "LISTEN & CONNECT", "SEE & UNDERSTAND"][i]}
                </span>
                <h3>{t.title}</h3>
                <p>{t.description}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>
      <section className="lesson-banner">
        <span className="lesson-banner-icon">
          <GraduationCap size={31} strokeWidth={1.5} />
        </span>
        <div>
          <span className="eyebrow">FROM CONTENT TO CONFIDENCE</span>
          <h2>A lesson, made easier to follow.</h2>
          <p>Simplify, translate, listen and check your understanding.</p>
        </div>
        <Link className="button" to="/learn">
          Build a lesson <ArrowRight size={18} />
        </Link>
      </section>
      <div className="dashboard-bottom">
        <section className="dashboard-panel">
          <div className="panel-heading">
            <h2>
              <Star size={18} />
              Your favourites
            </h2>
            <Link to="/tools" aria-label="Choose favourite tools">
              <Plus size={20} />
            </Link>
          </div>
          {ui.favourites.length ? (
            <div className="favourite-grid">
              {ui.favourites.map((p) => (
                <Link className="favourite-item" key={p} to={p}>
                  <ToolBadge path={p} size={20} />
                  <span>{toolTitle(p)}</span>
                  <CardArrow />
                </Link>
              ))}
            </div>
          ) : (
            <div className="empty-favourites">
              <span className="empty-icon">
                <Star size={27} strokeWidth={1.3} />
              </span>
              <h3>A little space for your go-to tools.</h3>
              <p>Tap a star in the tool library to make it yours.</p>
              <Link className="inline-action" to="/tools">
                Find your favourites <ArrowRight size={16} />
              </Link>
            </div>
          )}
        </section>
        <section className="dashboard-panel continue-panel">
          <div className="panel-heading">
            <h2>
              <Clock3 size={18} />
              Pick up where you left off
            </h2>
            <Link to="/saved" aria-label="Open private cloud library">
              <CardArrow />
            </Link>
          </div>
          {device.length ? (
            <div className="saved-document-list">
              {device
                .slice(-3)
                .reverse()
                .map((d) => (
                  <button key={d.id} onClick={() => transfer(d.text, "reader")}>
                    <ToolBadge path="/reader" size={18} />
                    <span>{d.title}</span>
                    <ArrowRight size={16} />
                  </button>
                ))}
            </div>
          ) : (
            <div className="continue-empty">
              <BookOpen size={25} strokeWidth={1.4} />
              <p>Your next good read starts here.</p>
              <Link to="/documents/select" className="inline-action">
                Open a document <ArrowRight size={16} />
              </Link>
            </div>
          )}
          <Link className="study-review-link" to="/study/review">
            <span>
              <GraduationCap size={19} />
              {due
                ? `${due} flashcards ready to review`
                : "Make a little time to learn"}
            </span>
            <ArrowRight size={17} />
          </Link>
        </section>
      </div>
      {recent.filter((p) => p !== "/home").length > 0 && (
        <section className="recent-strip" aria-label="Recent tools">
          <span>Recently opened</span>
          {recent
            .filter((p) => p !== "/home")
            .slice(0, 4)
            .map((p) => (
              <Link key={p} to={p}>
                {toolTitle(p)} <ArrowRight size={13} />
              </Link>
            ))}
        </section>
      )}
      <div className="workspace-personalise">
        <SlidersHorizontal size={18} />
        <p>A calmer workspace? Keep just the tools you need.</p>
        <Link to="/settings/workspace">
          Make it yours <ArrowRight size={15} />
        </Link>
      </div>
    </div>
  );
}
function ArrowUpRightIcon() {
  return <CardArrow />;
}
