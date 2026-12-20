import { useState } from "react";
import { Source, type AdvancedProps } from "./common";
import { speak, useMessage, useStopSpeech } from "./local";
import { parseDelimited } from "./core";
import { describeMath } from "./math";
export default function Structured({ path, text, setText }: AdvancedProps) {
  const [rows, setRows] = useState<string[][]>([]);
  const [row, setRow] = useState(1);
  const [col, setCol] = useState(0);
  const [description, setDescription] = useState<{
    speech: string;
    steps: string[];
  } | null>(null);
  const [spacing, setSpacing] = useState(0.08);
  const [syllables, setSyllables] = useState(false);
  const m = useMessage();
  useStopSpeech();
  function cell(r: number, c: number) {
    setRow(r);
    setCol(c);
    const value = rows[r]?.[c] || "Empty cell";
    void m.run(() =>
      speak(
        `Row ${r}, ${rows[r]?.[0] || ""}. Column ${c + 1}, ${rows[0]?.[c] || ""}. ${value}`,
      ),
    );
  }
  if (path === "/reader/math")
    return (
      <section className="panel">
        <p>
          Reads simple linear notation or MathML fractions, roots, powers and
          subscripts. Steps explain expression structure; this tool does not
          solve equations or verify calculations.
        </p>
        <Source text={text} setText={setText} />
        <button
          disabled={!text.trim()}
          onClick={() => m.run(() => setDescription(describeMath(text)))}
        >
          Explain expression structure
        </button>
        {description && (
          <>
            <p>{description.speech}</p>
            <ol>
              {description.steps.map((s, i) => (
                <li key={i}>
                  <button onClick={() => m.run(() => speak(s))}>
                    Read step {i + 1}
                  </button>{" "}
                  {s}
                </li>
              ))}
            </ol>
            <button onClick={() => m.run(() => speak(description.speech))}>
              Speak expression
            </button>
          </>
        )}
        <button onClick={() => speechSynthesis?.cancel()}>Stop speech</button>
        <p role="status">{m.message}</p>
      </section>
    );
  if (path === "/reader/tables")
    return (
      <section className="panel">
        <p>
          Paste CSV or tab-separated data. The first row supplies column
          headings; the first column labels rows. Use arrow keys inside the
          table navigator to move cells.
        </p>
        <Source text={text} setText={setText} />
        <button
          onClick={() =>
            m.run(() => {
              const data = parseDelimited(text);
              if (data.length < 2)
                throw Error("Include a heading row and at least one data row.");
              setRows(data);
              setRow(1);
              setCol(0);
            })
          }
        >
          Open table
        </button>
        {rows.length > 0 && (
          <>
            <div
              tabIndex={0}
              role="group"
              aria-label="Table navigator"
              onKeyDown={(e) => {
                const nextR = Math.max(
                  1,
                  Math.min(
                    rows.length - 1,
                    row +
                      (e.key === "ArrowDown"
                        ? 1
                        : e.key === "ArrowUp"
                          ? -1
                          : 0),
                  ),
                );
                const nextC = Math.max(
                  0,
                  Math.min(
                    rows[0].length - 1,
                    col +
                      (e.key === "ArrowRight"
                        ? 1
                        : e.key === "ArrowLeft"
                          ? -1
                          : 0),
                  ),
                );
                if (e.key.startsWith("Arrow")) {
                  e.preventDefault();
                  cell(nextR, nextC);
                }
              }}
            >
              <p aria-live="polite">
                Row {row}, column {col + 1}: {rows[row]?.[col]}
              </p>
              <button onClick={() => cell(Math.max(1, row - 1), col)}>
                Previous row
              </button>
              <button
                onClick={() => cell(Math.min(rows.length - 1, row + 1), col)}
              >
                Next row
              </button>
              <button onClick={() => cell(row, Math.max(0, col - 1))}>
                Previous column
              </button>
              <button
                onClick={() => cell(row, Math.min(rows[0].length - 1, col + 1))}
              >
                Next column
              </button>
            </div>
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    {rows[0].map((c, i) => (
                      <th scope="col" key={i}>
                        {c}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.slice(1).map((r, i) => (
                    <tr key={i}>
                      {rows[0].map((_, j) =>
                        j === 0 ? (
                          <th key={j} scope="row">
                            <button onClick={() => cell(i + 1, j)}>
                              {r[j] || "Empty"}
                            </button>
                          </th>
                        ) : (
                          <td
                            key={j}
                            className={
                              row === i + 1 && col === j ? "active-cell" : ""
                            }
                          >
                            <button onClick={() => cell(i + 1, j)}>
                              {r[j] || "Empty"}
                            </button>
                          </td>
                        ),
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
        <p role="status">{m.message}</p>
      </section>
    );
  return (
    <section className="panel">
      <Source text={text} setText={setText} />
      <label>
        Word spacing
        <input
          type="range"
          min={0}
          max={0.6}
          step={0.02}
          value={spacing}
          onChange={(e) => setSpacing(+e.target.value)}
        />
      </label>
      <label>
        <input
          type="checkbox"
          checked={syllables}
          onChange={(e) => setSyllables(e.target.checked)}
        />
        Highlight approximate English syllable groups
      </label>
      <p>
        Grouping is a visual heuristic, not a pronunciation guide or treatment.
        Other scripts keep their original text.
      </p>
      <div className="reading-guide" style={{ wordSpacing: `${spacing}em` }}>
        {text.split(/(\s+)/).map((word, i) =>
          syllables && /^[A-Za-z]{4,}$/.test(word) ? (
            <span key={i}>
              {(() => {
                const groups = word.match(
                  /[^aeiouy]*[aeiouy]+(?:[^aeiouy](?![aeiouy]))?|[^aeiouy]+$/gi,
                ) || [word];
                return groups.join("") === word ? groups : [word];
              })().map((s, j) => (
                <span key={j} className={j % 2 ? "syllable-alt" : ""}>
                  {s}
                </span>
              ))}
            </span>
          ) : (
            <span key={i}>{word}</span>
          ),
        )}
      </div>
      <button onClick={() => m.run(() => speak(text))}>Read aloud</button>
      <button onClick={() => speechSynthesis?.cancel()}>Stop speech</button>
      <p role="status">{m.message}</p>
    </section>
  );
}
