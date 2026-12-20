import { useState } from "react";
import { type AdvancedProps, Export, Import } from "./common";
import { useLocal, useMessage, speak, useStopSpeech } from "./local";
export default function Voice({ path }: AdvancedProps) {
  const defaults = [
    { id: "1", text: "Yes" },
    { id: "2", text: "No" },
    { id: "3", text: "I need help" },
    { id: "4", text: "Please give me a moment" },
    { id: "5", text: "Thank you" },
  ];
  const [phrases, savePhrases] = useLocal("phrases", defaults);
  const [terms, saveTerms] = useLocal<{ from: string; to: string }[]>(
    "pronunciation",
    [],
  );
  const [text, setText] = useState("");
  const [sound, setSound] = useState("");
  const [edit, setEdit] = useState(false);
  const m = useMessage();
  useStopSpeech();
  if (path === "/speech/pronunciation")
    return (
      <section className="panel">
        <p>
          Literal, case-sensitive replacements are used by the communication
          board, book readers and reading practice. These affect device speech,
          not downloaded provider audio.
        </p>
        <label>
          Written word
          <input
            value={text}
            maxLength={80}
            onChange={(e) => setText(e.target.value)}
          />
        </label>
        <label>
          Speak as
          <input
            value={sound}
            maxLength={120}
            onChange={(e) => setSound(e.target.value)}
          />
        </label>
        <button
          disabled={!text.trim() || !sound.trim()}
          onClick={() => {
            saveTerms(
              [
                ...terms.filter((t) => t.from !== text),
                { from: text, to: sound },
              ].slice(-100),
            );
            setText("");
            setSound("");
          }}
        >
          Save pronunciation
        </button>
        {terms.map((t) => (
          <div className="finding" key={t.from}>
            <span>
              {t.from} → {t.to}
            </span>
            <button onClick={() => m.run(() => speak(t.from))}>
              Test {t.from}
            </button>
            <button
              onClick={() => saveTerms(terms.filter((v) => v.from !== t.from))}
            >
              Remove {t.from}
            </button>
          </div>
        ))}
        <Export value={terms} />
        <Import
          onData={(raw) => {
            if (
              !Array.isArray(raw) ||
              raw.length > 100 ||
              raw.some(
                (v) =>
                  typeof v.from !== "string" ||
                  !v.from ||
                  v.from.length > 80 ||
                  typeof v.to !== "string" ||
                  v.to.length > 120,
              )
            )
              throw Error("Invalid pronunciation dictionary.");
            saveTerms(raw);
          }}
        />
        <p role="status">{m.message}</p>
      </section>
    );
  return (
    <section className="panel">
      <p>
        Choose a phrase to speak using this device. No AI connection is needed.
        Edit mode lets you change or remove phrases.
      </p>
      <label>
        <input
          type="checkbox"
          checked={edit}
          onChange={(e) => setEdit(e.target.checked)}
        />
        Edit board
      </label>
      <div className="communication-grid">
        {phrases.map((p) => (
          <div key={p.id}>
            <button
              className="phrase-button"
              onClick={() => m.run(() => speak(p.text))}
            >
              {p.text}
            </button>
            {edit && (
              <>
                <input
                  aria-label={`Edit ${p.text}`}
                  value={p.text}
                  maxLength={200}
                  onChange={(e) =>
                    savePhrases(
                      phrases.map((v) =>
                        v.id === p.id ? { ...v, text: e.target.value } : v,
                      ),
                    )
                  }
                />
                <button
                  onClick={() =>
                    savePhrases(phrases.filter((v) => v.id !== p.id))
                  }
                >
                  Remove phrase
                </button>
              </>
            )}
          </div>
        ))}
      </div>
      <label>
        New phrase
        <input
          value={text}
          maxLength={200}
          onChange={(e) => setText(e.target.value)}
        />
      </label>
      <button
        disabled={!text.trim() || phrases.length >= 48}
        onClick={() => {
          savePhrases([...phrases, { id: crypto.randomUUID(), text }]);
          setText("");
        }}
      >
        Add phrase
      </button>
      <button onClick={() => speechSynthesis?.cancel()}>Stop speaking</button>
      <Export value={phrases} />
      <Import
        onData={(raw) => {
          if (
            !Array.isArray(raw) ||
            raw.length > 48 ||
            raw.some(
              (v) =>
                typeof v.text !== "string" ||
                !v.text.trim() ||
                v.text.length > 200,
            )
          )
            throw Error("Invalid board.");
          savePhrases(
            raw.map((v) => ({ id: crypto.randomUUID(), text: v.text })),
          );
        }}
      />
      <p role="status">{m.message}</p>
    </section>
  );
}
