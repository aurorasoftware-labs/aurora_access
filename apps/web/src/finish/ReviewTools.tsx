import { useState } from "react";
import { Link } from "react-router-dom";
import { useWorkbench } from "./state";
import { meaningFlags } from "./core";
import type { FinishProps } from "./HomeTools";
import { downloadData } from "../enhancements/common";
export default function ReviewTools({ path, text, output }: FinishProps) {
  const { results, receipts, coverage } = useWorkbench();
  const [source, setSource] = useState(text || results[0]?.source || "");
  const [draft, setDraft] = useState(output || results[0]?.output || "");
  const [ack, setAck] = useState(false);
  if (path === "/privacy/receipt")
    return (
      <section className="panel">
        <p>
          Receipts cover instrumented extraction, personal AI and explicit save
          actions in this tab. They contain operation, destination, time, status
          and character counts—not keys or document content. Earlier sessions
          and uninstrumented operations are not reconstructed.
        </p>
        <p>
          Personal AI requests pass through Aurora’s API to your provider;
          fallback/retries can occur. Failed or cancelled requests may already
          have reached a provider. Provider retention terms apply. A completed
          processing receipt does not imply a cloud save; explicit saves have
          separate receipts.
        </p>
        <button
          disabled={!receipts.length}
          onClick={() =>
            downloadData(
              JSON.stringify(receipts, null, 2),
              "aurora-privacy-receipts.json",
              "application/json",
            )
          }
        >
          Export receipt metadata
        </button>
        {receipts.map((r) => (
          <article className="finding" key={r.id}>
            <h2>{r.operation}</h2>
            <dl>
              <dt>Time</dt>
              <dd>{new Date(r.at).toLocaleString()}</dd>
              <dt>Destination</dt>
              <dd>
                {r.destination === "personal-provider"
                  ? `Aurora API → ${r.provider || "personal provider; final provider unconfirmed"}`
                  : r.destination === "cloud"
                    ? "Private Firebase account"
                    : r.destination === "device"
                      ? "This browser’s device storage"
                      : "Local browser processing"}
              </dd>
              <dt>Status</dt>
              <dd>{r.status}</dd>
              <dt>Processed/saved characters</dt>
              <dd>{r.characters}</dd>
              <dt>Storage</dt>
              <dd>{r.storage}</dd>
            </dl>
          </article>
        ))}
        {!receipts.length && <p>No receipts recorded in this tab yet.</p>}
      </section>
    );
  if (path === "/documents/coverage")
    return (
      <section className="panel">
        <p>
          Coverage reports describe local PDF/document extraction in this tab.
          Skipped pages distinguish unselected content from limits or errors. A
          partial page contains only an excerpt; inspect it before AI
          processing.
        </p>
        <Link to="/documents/select">Choose pages or retry a selection</Link>
        {coverage.map((c) => (
          <article key={c.id} className="finding">
            <h2>
              {c.kind} · {new Date(c.at).toLocaleTimeString()}
            </h2>
            <p>
              {c.units.filter((u) => u.status === "success").length} succeeded,{" "}
              {c.units.filter((u) => u.status === "partial").length} partial,{" "}
              {c.units.filter((u) => u.status === "failed").length} failed,{" "}
              {c.units.filter((u) => u.status === "skipped").length} skipped,{" "}
              {c.units.filter((u) => u.status === "cancelled").length}{" "}
              cancelled.
            </p>
            <p>
              {c.characters} included characters.{" "}
              {c.truncated
                ? "Content was omitted because of a character limit."
                : "No character-limit truncation recorded."}
            </p>
            <ul>
              {c.units.map((u) => (
                <li key={u.number}>
                  {u.number ? "Page " + u.number : "Document"}:{" "}
                  <strong>{u.status}</strong> · {u.included}/{u.characters}{" "}
                  characters included {u.reason && "— " + u.reason}
                </li>
              ))}
            </ul>
          </article>
        ))}
        {!coverage.length && (
          <p>
            Open a document in Reader or the selection tool to generate
            coverage.
          </p>
        )}
      </section>
    );
  const flags = meaningFlags(source, draft);
  return (
    <section className="panel">
      <p>
        This local comparison flags changed number/date tokens, possible
        Latin-script names and missing English qualifications. It is a review
        aid, not proof of equivalent meaning. Translations, paraphrases and
        other scripts require human review.
      </p>
      <label>
        Load a result from this tab
        <select
          defaultValue=""
          onChange={(e) => {
            const r = results[+e.target.value];
            if (r) {
              setSource(r.source);
              setDraft(r.output);
              setAck(false);
            }
          }}
        >
          <option value="">Choose a result</option>
          {results.map((r, i) => (
            <option key={i} value={i}>
              {r.operation} · {new Date(r.at).toLocaleTimeString()}
            </option>
          ))}
        </select>
      </label>
      <div className="parallel-reader">
        <label>
          Original source
          <textarea
            value={source}
            maxLength={200000}
            onChange={(e) => {
              setSource(e.target.value);
              setAck(false);
            }}
          />
        </label>
        <label>
          Rewrite or translation
          <textarea
            value={draft}
            maxLength={200000}
            onChange={(e) => {
              setDraft(e.target.value);
              setAck(false);
            }}
          />
        </label>
      </div>
      <h2>Items to check</h2>
      {flags.length ? (
        <ul>
          {flags.map((f, i) => (
            <li key={i}>
              <strong>{f.kind}:</strong> {f.detail}
            </li>
          ))}
        </ul>
      ) : (
        <p>
          No tracked differences detected. This does not establish accuracy or
          completeness.
        </p>
      )}
      <label>
        <input
          type="checkbox"
          checked={ack}
          onChange={(e) => setAck(e.target.checked)}
        />
        I reviewed the flagged details and the full source meaning
      </label>
      <button
        disabled={!ack || !draft}
        onClick={() => downloadData(draft, "reviewed-text.txt")}
      >
        Export reviewed text
      </button>
    </section>
  );
}
