import { useEffect, useState } from "react";
import { useFeatures } from "../enhancements/state";
import { type AdvancedProps, Source, Export, Import } from "./common";
import { useLocal, useMessage, speak, useStopSpeech } from "./local";
import { nextReview } from "./core";
type ReviewCard = {
  id: string;
  question: string;
  answer: string;
  days: number;
  due: number;
};
export default function Learning({ path, text, setText }: AdvancedProps) {
  const { study } = useFeatures();
  const [cards, saveCards] = useLocal<ReviewCard[]>("reviews", []);
  const [revealed, setRevealed] = useState(false);
  const [goal, saveGoal] = useLocal("goal", 500);
  const [logs, saveLogs] = useLocal<{ date: string; words: number }[]>(
    "reading-log",
    [],
  );
  const [rate, setRate] = useState(1);
  const [started, setStarted] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [response, setResponse] = useState("");
  const [finished, setFinished] = useState(false);
  const m = useMessage();
  useStopSpeech();
  useEffect(() => {
    if (started === null) return;
    const id = setInterval(
      () => setElapsed((Date.now() - started) / 1000),
      1000,
    );
    return () => clearInterval(id);
  }, [started]);
  const today = new Date().toLocaleDateString("en-CA");
  const count = text.trim() ? text.trim().split(/\s+/).length : 0;
  const done = logs
    .filter((l) => l.date === today)
    .reduce((n, l) => n + l.words, 0);
  const due = cards.filter((c) => c.due <= Date.now());
  const card = due[0];
  if (path === "/study/review")
    return (
      <section className="panel">
        <p>
          Review schedules stay on this device. Again: 10 minutes; Good: at
          least 1 day; Easy: at least 4 days. No notifications are enabled
          automatically.
        </p>
        <button
          disabled={!study.cards?.length}
          onClick={() =>
            m.run(() => {
              const next = study.cards!.map((c) => ({
                ...c,
                id: crypto.randomUUID(),
                days: 0,
                due: Date.now(),
              }));
              saveCards([...cards, ...next].slice(-200));
              m.setMessage("Study cards added to your review deck.");
            })
          }
        >
          Add current study flashcards
        </button>
        <p>
          {due.length} due / {cards.length} saved
        </p>
        {card && (
          <article>
            <h2>{card.question}</h2>
            <button onClick={() => setRevealed(!revealed)}>
              {revealed ? "Hide answer" : "Show answer"}
            </button>
            {revealed && (
              <>
                <p>{card.answer}</p>
                <div className="actions">
                  {(["again", "good", "easy"] as const).map((r) => (
                    <button
                      key={r}
                      onClick={() => {
                        saveCards(
                          cards.map((c) =>
                            c.id === card.id
                              ? { ...c, ...nextReview(c.days, r) }
                              : c,
                          ),
                        );
                        setRevealed(false);
                      }}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </>
            )}
            <button
              onClick={() => saveCards(cards.filter((c) => c.id !== card.id))}
            >
              Remove card
            </button>
          </article>
        )}
        <Export value={cards} />
        <Import
          onData={(raw) => {
            if (
              !Array.isArray(raw) ||
              raw.length > 200 ||
              raw.some(
                (c) =>
                  !c ||
                  typeof c.question !== "string" ||
                  c.question.length > 1000 ||
                  typeof c.answer !== "string" ||
                  c.answer.length > 3000 ||
                  !Number.isFinite(c.due) ||
                  !Number.isFinite(c.days) ||
                  c.days < 0,
              )
            )
              throw Error("Invalid review deck.");
            saveCards(raw.map((c) => ({ ...c, id: crypto.randomUUID() })));
          }}
        />
        <p role="status">{m.message}</p>
      </section>
    );
  if (path === "/reader/goals")
    return (
      <section className="panel">
        <label>
          Daily word target
          <input
            type="number"
            min={10}
            max={100000}
            value={goal}
            onChange={(e) =>
              saveGoal(Math.max(10, Math.min(100000, +e.target.value)))
            }
          />
        </label>
        <Source text={text} setText={setText} />
        <p>{count} words in the current passage.</p>
        <button
          disabled={!count}
          onClick={() => {
            saveLogs([...logs, { date: today, words: count }].slice(-365));
            m.setMessage("Reading session recorded.");
          }}
        >
          Mark this passage read
        </button>
        <progress
          max={goal}
          value={Math.min(goal, done)}
          aria-label="Daily reading goal"
        />
        <p>
          {done} / {goal} words today
        </p>
        <Export value={{ goal, logs }} />
        <button onClick={() => saveLogs([])}>Clear reading log</button>
        <p role="status">{m.message}</p>
      </section>
    );
  return (
    <section className="panel">
      <Source text={text} setText={setText} />
      <label>
        Practice speech rate: {rate.toFixed(1)}×
        <input
          type="range"
          min={0.5}
          max={2}
          step={0.1}
          value={rate}
          onChange={(e) => setRate(+e.target.value)}
        />
      </label>
      <div className="actions">
        <button
          disabled={!count || started !== null}
          onClick={() => {
            setStarted(Date.now());
            setElapsed(0);
            setFinished(false);
            void m.run(() => speak(text, rate));
          }}
        >
          Start reading practice
        </button>
        <button
          disabled={started === null}
          onClick={() => {
            setStarted(null);
            setFinished(true);
            speechSynthesis?.cancel();
          }}
        >
          Finish passage
        </button>
        <button
          onClick={() =>
            setRate(Math.min(2, Math.round((rate + 0.1) * 10) / 10))
          }
        >
          Increase speed by 0.1
        </button>
      </div>
      <p role="timer">{Math.round(elapsed)} seconds</p>
      {finished && elapsed > 0 && (
        <p>
          Recorded pace: {Math.round((count / elapsed) * 60)} words/minute. This
          is a practice measure, not an assessment.
        </p>
      )}
      <h2>Optional self-check</h2>
      <label>
        Comprehension question
        <input value={question} onChange={(e) => setQuestion(e.target.value)} />
      </label>
      <label>
        Reference answer
        <input value={answer} onChange={(e) => setAnswer(e.target.value)} />
      </label>
      <label>
        Your answer
        <textarea
          value={response}
          onChange={(e) => setResponse(e.target.value)}
        />
      </label>
      <button
        onClick={() =>
          m.setMessage(
            `Review your answer against: ${answer || "Add a reference answer first."}`,
          )
        }
      >
        Review answer
      </button>
      <p role="status">{m.message}</p>
    </section>
  );
}
