import { finalRoutes } from "../finish/core";
import { useWorkbench } from "../finish/state";
import { visibleTool } from "../finish/navigation";
import { additionalRoutes } from "../advanced/core";
import { useState } from "react";
import { Link } from "react-router-dom";
import { enhancementRoutes } from "../../../../packages/shared/enhancements";
import StudyTools from "./StudyTools";
import ReadingTools from "./ReadingTools";
import ConfigTools from "./ConfigTools";
import TranscriptTools from "./TranscriptTools";
import SpeechTools from "./SpeechTools";
import OfflineLanguages from "./OfflineLanguages";
import DocumentTools from "./DocumentTools";
import AuditTools from "./AuditTools";
import BudgetTools from "./BudgetTools";
import type { TextProps } from "./common";
const groupNames: Record<string, string> = {
  config: "Settings",
  reading: "Reading",
  study: "Study",
  documents: "Documents",
  transcript: "Transcripts",
  captions: "Captions",
  speech: "Speech",
  offline: "Offline OCR",
  browser: "Browser",
  audit: "Website audit",
  budget: "Management",
  language: "Languages",
  library: "Library",
  learning: "Study",
  document: "Documents",
  assistance: "Assistance",
  voice: "Speech",
  privacy: "Privacy",
  profile: "Profiles",
  book: "Books",
  structured: "Structured reading",
  caption: "Captions",
  visual: "Images",
  community: "Community",
};
export function ToolDirectory() {
  const { ui, saveUI } = useWorkbench();
  const [query, setQuery] = useState("");
  const selected = [
    ...enhancementRoutes,
    ...additionalRoutes,
    ...finalRoutes.map(([url, title]) => [url, title, "Workspace"] as const),
  ].filter(
    ([url, title, group]) =>
      visibleTool(url, ui.chosen, ui.simple) &&
      `${url} ${title} ${group}`.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <>
      <div className="page-title">
        <div>
          <div className="eyebrow">AURORA TOOL DIRECTORY</div>
          <h1>Choose your next tool.</h1>
          <p>
            Every tool has its own URL. You can bookmark it, share the link and
            use Back/Forward normally. Private document content is never placed
            in the URL.
          </p>
        </div>
      </div>
      <section className="panel">
        <label>
          Find a tool
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <p role="status">{selected.length} tools</p>
        {ui.simple && (
          <button onClick={() => saveUI({ ...ui, simple: false })}>
            Show every tool
          </button>
        )}
      </section>
      <div className="feature-directory">
        {selected.map(([url, title, group]) => (
          <article className="panel feature-link" key={url}>
            <Link to={url}>
              <span className="eyebrow">{groupNames[group] || group}</span>
              <h2>{title}</h2>
              <p>{url}</p>
            </Link>
            <button
              aria-pressed={ui.favourites.includes(url)}
              onClick={() =>
                saveUI({
                  ...ui,
                  favourites: ui.favourites.includes(url)
                    ? ui.favourites.filter((p) => p !== url)
                    : [...ui.favourites, url],
                })
              }
            >
              {ui.favourites.includes(url)
                ? "Remove favourite"
                : "Add favourite"}
            </button>
          </article>
        ))}
      </div>
    </>
  );
}
export default function FeaturePage({
  path,
  ...props
}: { path: string } & TextProps) {
  const entry = enhancementRoutes.find(([url]) => url === path);
  const [status, setStatus] = useState("");
  if (!entry) return <p>Tool not found.</p>;
  const [, title, group] = entry;
  const body =
    group === "study" ? (
      <StudyTools path={path} {...props} />
    ) : group === "reading" ? (
      <ReadingTools path={path} {...props} />
    ) : group === "config" ? (
      <ConfigTools path={path} />
    ) : group === "transcript" ? (
      <TranscriptTools path={path} />
    ) : group === "captions" || group === "speech" ? (
      <SpeechTools path={path} {...props} />
    ) : group === "offline" ? (
      <OfflineLanguages {...props} />
    ) : group === "documents" ? (
      <DocumentTools path={path} {...props} />
    ) : group === "audit" ? (
      <AuditTools path={path} />
    ) : group === "budget" ? (
      <BudgetTools />
    ) : (
      <section className="panel">
        <h2>Right-click selected text</h2>
        <p>
          The Aurora browser extension adds Read, Simplify and Translate to the
          selection context menu. It transfers the selected text into the
          corresponding tool, with its own URL. Form fields and protected
          browser pages are excluded.
        </p>
        <ol>
          <li>Download and extract the extension package.</li>
          <li>
            Review/install it using your browser or organisation’s approved
            extension process.
          </li>
          <li>
            Select text on a readable webpage, right-click and choose an Aurora
            action.
          </li>
          <li>
            Review the imported text. AI actions still require your key and
            consent.
          </li>
        </ol>
        <a
          className="button primary"
          href="/downloads/aurora-browser-extension.zip"
          download
        >
          Download browser extension
        </a>
        <p>
          The package targets the production Aurora origin. Store publication
          and user installation are separate from this download.
        </p>
      </section>
    );
  return (
    <>
      <div className="page-title">
        <div>
          <div className="eyebrow">
            AURORA {(groupNames[group] || group).toUpperCase()}
          </div>
          <h1>{title}</h1>
          <p>
            <Link to="/tools">All tools</Link> · {path}
          </p>
        </div>
        <button
          onClick={() =>
            navigator.clipboard
              .writeText(location.origin + path)
              .then(() =>
                setStatus(
                  "Tool link copied. Document content was not included.",
                ),
              )
              .catch(() => setStatus("Copy the address from your browser."))
          }
        >
          Copy page link
        </button>
      </div>
      {status && <p role="status">{status}</p>}
      {body}
    </>
  );
}
