import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Consent, useAI } from "../enhancements/common";
import { useFeatures } from "../enhancements/state";
import { useWorkbench } from "./state";
import { speak, useStopSpeech } from "../advanced/local";
import { languageNames } from "../advanced/core";
import { meaningFlags } from "./core";
import type { FinishProps } from "./HomeTools";
export default function Lesson({ text, setText, setOutput }: FinishProps) {
  const { lesson, setLesson } = useWorkbench();
  const { setStudy } = useFeatures();
  const [step, setStep] = useState(0);
  const [consent, setConsent] = useState(false);
  const [reviewed, setReviewed] = useState(false);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [graded, setGraded] = useState(false);
  const [readVersion, setReadVersion] = useState("simplified");
  const ai = useAI();
  useStopSpeech();
  useEffect(() => {
    if (text !== lesson.source)
      setLesson({
        source: text,
        simplified: "",
        translated: "",
        language: lesson.language,
      });
  }, [text]);
  const labels = [
    "Choose content",
    "Simplify",
    "Translate",
    "Read aloud",
    "Comprehension",
  ];
  async function generate(kind: "simplify" | "translate" | "quiz") {
    try {
      const source =
        kind === "translate"
          ? lesson.simplified || lesson.source
          : lesson.source;
      const raw = await ai.generate(
        source,
        kind === "quiz" ? "quiz" : "rewrite",
        {
          operation: kind === "quiz" ? "simplify" : kind,
          language: lesson.language,
        },
      );
      if (kind === "simplify") {
        setLesson({
          ...lesson,
          simplified: raw,
          translated: "",
          questions: undefined,
        });
        setOutput(raw);
        setReviewed(false);
      } else if (kind === "translate") {
        setLesson({ ...lesson, translated: raw });
        setOutput(raw);
      } else {
        const data = JSON.parse(raw);
        setLesson({ ...lesson, questions: data.questions });
        setStudy((s) => ({ ...s, questions: data.questions }));
        setAnswers({});
        setGraded(false);
      }
    } catch (e) {
      ai.setStatus((e as Error).message);
    }
  }
  const content =
    readVersion === "translated"
      ? lesson.translated
      : readVersion === "source"
        ? lesson.source
        : lesson.simplified || lesson.source;
  const flags = meaningFlags(lesson.source, lesson.simplified);
  return (
    <section className="panel">
      <p>
        One lesson, five steps. Each AI action uses your personal connection and
        starts only when you press its button. Review generated content before
        moving on. The existing preset demo remains separate.
      </p>
      <progress
        value={step + 1}
        max={5}
        aria-label="Lesson workflow progress"
      />
      <h2>
        {step + 1}. {labels[step]}
      </h2>
      {step === 0 && (
        <>
          <label>
            Lesson source
            <textarea
              value={lesson.source}
              maxLength={40000}
              onChange={(e) => {
                setLesson({
                  ...lesson,
                  source: e.target.value,
                  simplified: "",
                  translated: "",
                  questions: undefined,
                });
                setText(e.target.value);
                setReviewed(false);
              }}
            />
          </label>
          <p>{lesson.source.length}/40,000 characters</p>
          <Link to="/documents/select">
            Choose PDF pages or document sections first
          </Link>
          <p>
            Changing the source clears derived lesson outputs so older results
            are not mistaken for this source.
          </p>
        </>
      )}
      {(step === 1 || step === 2 || step === 4) && (
        <Consent
          value={consent}
          onChange={(value) => {
            setConsent(value);
            if (!value) ai.cancel();
          }}
        />
      )}
      {step === 1 && (
        <>
          <button
            disabled={
              !consent ||
              ai.busy ||
              !lesson.source.trim() ||
              lesson.source.length > 40000
            }
            onClick={() => generate("simplify")}
          >
            Create simple explanation
          </button>
          <label>
            Review and edit the explanation
            <textarea
              value={lesson.simplified}
              maxLength={40000}
              onChange={(e) => {
                setLesson({
                  ...lesson,
                  simplified: e.target.value,
                  translated: "",
                  questions: undefined,
                });
                setReviewed(false);
              }}
            />
          </label>
          {flags.length > 0 && (
            <details>
              <summary>{flags.length} meaning details to check</summary>
              <ul>
                {flags.map((f, i) => (
                  <li key={i}>
                    {f.kind}: {f.detail}
                  </li>
                ))}
              </ul>
            </details>
          )}
          <label>
            <input
              type="checkbox"
              checked={reviewed}
              onChange={(e) => setReviewed(e.target.checked)}
            />
            I reviewed this explanation against the original source
          </label>
        </>
      )}
      {step === 2 && (
        <>
          <label>
            Target language
            <select
              value={lesson.language}
              onChange={(e) =>
                setLesson({
                  ...lesson,
                  language: e.target.value,
                  translated: "",
                })
              }
            >
              {languageNames.map((l) => (
                <option key={l}>{l}</option>
              ))}
            </select>
          </label>
          <p>
            Translation uses the reviewed explanation and your saved terminology
            preferences. You can skip this optional step.
          </p>
          <button
            disabled={
              !consent ||
              ai.busy ||
              !(lesson.simplified || lesson.source).trim()
            }
            onClick={() => generate("translate")}
          >
            Translate this lesson
          </button>
          <label>
            Review translation
            <textarea
              value={lesson.translated}
              maxLength={40000}
              onChange={(e) =>
                setLesson({ ...lesson, translated: e.target.value })
              }
            />
          </label>
        </>
      )}
      {step === 3 && (
        <>
          <label>
            Read this version
            <select
              value={readVersion}
              onChange={(e) => setReadVersion(e.target.value)}
            >
              <option value="simplified">Reviewed explanation</option>
              <option value="source">Original source</option>
              <option value="translated" disabled={!lesson.translated}>
                Translation
              </option>
            </select>
          </label>
          <p className="output">{content}</p>
          <button
            disabled={!content.trim()}
            onClick={() => {
              try {
                speak(content);
              } catch (e) {
                ai.setStatus((e as Error).message);
              }
            }}
          >
            Read aloud using this device
          </button>
          <button onClick={() => window.speechSynthesis?.pause()}>Pause</button>
          <button onClick={() => window.speechSynthesis?.resume()}>
            Resume
          </button>
          <button onClick={() => window.speechSynthesis?.cancel()}>Stop</button>
          <p>
            Available voices depend on the device. No AI speech request is made
            by these controls.
          </p>
        </>
      )}
      {step === 4 && (
        <>
          <button
            disabled={!consent || ai.busy || !lesson.source.trim()}
            onClick={() => generate("quiz")}
          >
            Create source-based comprehension check
          </button>
          {lesson.questions?.map((q, i) => (
            <fieldset key={i}>
              <legend>{q.question}</legend>
              {q.options.map((o, j) => (
                <label key={j}>
                  <input
                    type="radio"
                    name={"lesson-question-" + i}
                    checked={answers[i] === j}
                    onChange={() => {
                      setAnswers({ ...answers, [i]: j });
                      setGraded(false);
                    }}
                  />
                  {o}
                </label>
              ))}
              {graded && (
                <p>
                  {answers[i] === q.correct ? "Correct." : "Review the source."}{" "}
                  {q.explanation}
                </p>
              )}
            </fieldset>
          ))}
          {lesson.questions && (
            <>
              <button
                disabled={lesson.questions.some(
                  (_, i) => answers[i] === undefined,
                )}
                onClick={() => setGraded(true)}
              >
                Check answers
              </button>
              {graded && (
                <p role="status">
                  {
                    lesson.questions.filter((q, i) => answers[i] === q.correct)
                      .length
                  }
                  /{lesson.questions.length} correct. Review generated questions
                  against the source.
                </p>
              )}
            </>
          )}
          <Link className="button" to="/export/bundle?content=lesson">
            Share the completed lesson bundle
          </Link>
        </>
      )}
      {ai.busy && <button onClick={ai.cancel}>Cancel processing</button>}
      <p role="status">{ai.status}</p>
      <div className="actions">
        <button
          disabled={step === 0 || ai.busy}
          onClick={() => {
            speechSynthesis?.cancel();
            setStep(step - 1);
          }}
        >
          Previous step
        </button>
        <button
          disabled={
            step === 4 ||
            ai.busy ||
            (step === 0 &&
              (!lesson.source.trim() || lesson.source.length > 40000)) ||
            (step === 1 && (!lesson.simplified.trim() || !reviewed))
          }
          onClick={() => {
            speechSynthesis?.cancel();
            setStep(step + 1);
          }}
        >
          {step === 2 && !lesson.translated
            ? "Skip translation and continue"
            : "Next step"}
        </button>
      </div>
    </section>
  );
}
