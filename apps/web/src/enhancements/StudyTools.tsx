import { useState } from "react";
import { Link } from "react-router-dom";
import { Consent, downloadData, useAI, type TextProps } from "./common";
import { useFeatures } from "./state";
export default function StudyTools({
  path,
  text,
  setText,
}: { path: string } & TextProps) {
  const [consent, setConsent] = useState(false);
  const [question, setQuestion] = useState("");
  const [word, setWord] = useState("");
  const [definition, setDefinition] = useState("");
  const [revealed, setRevealed] = useState<Record<number, boolean>>({});
  const [choices, setChoices] = useState<Record<number, number>>({});
  const [graded, setGraded] = useState(false);
  const ai = useAI();
  const { study, setStudy } = useFeatures();
  const kind =
    path === "/study/flashcards"
      ? "flashcards"
      : path === "/study/quiz"
        ? "quiz"
        : path === "/reader/dictionary"
          ? "dictionary"
          : "qa";
  async function generate() {
    try {
      const result = await ai.generate(text, kind, {
        question:
          kind === "dictionary" ? `Explain the word: ${word}` : question,
      });
      if (kind === "dictionary") setDefinition(result);
      else {
        const parsed = JSON.parse(result);
        setStudy((current) => ({
          ...current,
          ...parsed,
          ...(kind === "qa" ? { answer: parsed } : {}),
        }));
        setChoices({});
        setGraded(false);
        setRevealed({});
      }
    } catch (error) {
      ai.setStatus((error as Error).message);
    }
  }
  return (
    <>
      <section className="panel">
        <label>
          Source document text
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={40000}
            onSelect={(event) => {
              if (kind !== "dictionary") return;
              const input = event.currentTarget;
              const selected = input.value
                .slice(input.selectionStart, input.selectionEnd)
                .trim();
              if (selected && selected.length <= 100) setWord(selected);
            }}
          />
        </label>
        <p>
          {text.length}/40,000 characters. AI-generated study material needs
          review against the source.
        </p>
        {kind === "qa" && (
          <label>
            Question about this source
            <input
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              maxLength={2000}
            />
          </label>
        )}
        {kind === "dictionary" && (
          <label>
            Word or phrase to explain
            <input
              value={word}
              onChange={(e) => setWord(e.target.value)}
              maxLength={100}
            />
          </label>
        )}
        <Consent value={consent} onChange={setConsent} />
        <div className="actions">
          <button
            className="primary"
            disabled={
              !consent ||
              ai.busy ||
              !text.trim() ||
              (kind === "qa" && !question.trim()) ||
              (kind === "dictionary" && !word.trim())
            }
            onClick={generate}
          >
            {ai.busy
              ? "Generating…"
              : kind === "flashcards"
                ? "Generate flashcards"
                : kind === "quiz"
                  ? "Generate quiz"
                  : kind === "dictionary"
                    ? "Explain word"
                    : "Answer from this source"}
          </button>
          {ai.busy && <button onClick={ai.cancel}>Cancel</button>}
        </div>
        <p role="status">{ai.status}</p>
      </section>
      {kind === "flashcards" &&
        study.cards?.map((card, i) => (
          <article className="panel" key={i}>
            <h2>Card {i + 1}</h2>
            <label>
              Question
              <input
                value={card.question}
                onChange={(e) =>
                  setStudy({
                    ...study,
                    cards: study.cards!.map((c, j) =>
                      j === i ? { ...c, question: e.target.value } : c,
                    ),
                  })
                }
              />
            </label>
            <button
              aria-expanded={Boolean(revealed[i])}
              onClick={() => setRevealed({ ...revealed, [i]: !revealed[i] })}
            >
              {revealed[i] ? "Hide answer" : "Show answer"}
            </button>
            {revealed[i] && (
              <label>
                Answer
                <textarea
                  value={card.answer}
                  onChange={(e) =>
                    setStudy({
                      ...study,
                      cards: study.cards!.map((c, j) =>
                        j === i ? { ...c, answer: e.target.value } : c,
                      ),
                    })
                  }
                />
              </label>
            )}
          </article>
        ))}
      {kind === "quiz" && study.questions && (
        <section className="panel">
          <h2>Practice quiz</h2>
          {study.questions.map((item, i) => (
            <fieldset key={i}>
              <legend>
                {i + 1}. {item.question}
              </legend>
              {item.options.map((option, j) => (
                <label key={j}>
                  <input
                    type="radio"
                    name={`quiz-${i}`}
                    checked={choices[i] === j}
                    onChange={() => {
                      setChoices({ ...choices, [i]: j });
                      setGraded(false);
                    }}
                  />
                  {option}
                </label>
              ))}
              {graded && (
                <p>
                  {choices[i] === item.correct
                    ? "Correct"
                    : "Review this answer"}
                  : {item.explanation} Correct answer:{" "}
                  {item.options[item.correct]}
                </p>
              )}
            </fieldset>
          ))}
          <button
            disabled={Object.keys(choices).length < study.questions.length}
            onClick={() => setGraded(true)}
          >
            Check answers
          </button>
          {graded && (
            <p role="status">
              Score:{" "}
              {
                study.questions.filter((item, i) => item.correct === choices[i])
                  .length
              }
              /{study.questions.length}. Recheck explanations against the
              source.
            </p>
          )}
        </section>
      )}
      {kind === "qa" && study.answer && (
        <section className="panel">
          <h2>Answer</h2>
          <p className="output">{study.answer.answer}</p>
          <h3>Source excerpts</h3>
          {study.answer.citations.length ? (
            study.answer.citations.map((c, i) => (
              <blockquote key={i}>{c.quote}</blockquote>
            ))
          ) : (
            <p>
              No matching source quotation was supplied. The answer may not be
              available in this document.
            </p>
          )}
          <p>
            Quoted text is checked against your source. Review whether each
            excerpt supports the answer.
          </p>
        </section>
      )}
      {kind === "dictionary" && definition && (
        <section className="panel">
          <h2>{word}</h2>
          <p className="output">{definition}</p>
          <button
            onClick={() => {
              try {
                const items = JSON.parse(
                  localStorage.getItem("aurora.glossary") || "[]",
                );
                localStorage.setItem(
                  "aurora.glossary",
                  JSON.stringify([
                    ...items.slice(-199),
                    { id: crypto.randomUUID(), term: word, definition },
                  ]),
                );
                ai.setStatus("Saved to your personal glossary on this device.");
              } catch {
                ai.setStatus("Could not save on this device.");
              }
            }}
          >
            Save explanation to my glossary
          </button>
          <Link className="button" to="/reader/glossary">
            Open personal glossary
          </Link>
        </section>
      )}
      {((kind === "flashcards" && study.cards) ||
        (kind === "quiz" && study.questions)) && (
        <div className="actions">
          <button
            onClick={() =>
              downloadData(
                JSON.stringify(
                  kind === "flashcards"
                    ? { cards: study.cards }
                    : { questions: study.questions },
                  null,
                  2,
                ),
                `aurora-${kind}.json`,
                "application/json",
              )
            }
          >
            Export editable JSON
          </button>
          <Link className="button" to="/study/export">
            Create study document
          </Link>
        </div>
      )}
    </>
  );
}
