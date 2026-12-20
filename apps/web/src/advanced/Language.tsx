import { useState } from "react";
import { AIAction, Source, Export, Import, type AdvancedProps } from "./common";
import { useLocal, useMessage } from "./local";
import { detectScript, languageNames, type GlossaryTerm } from "./core";
import { usePersonalProviders } from "../PersonalProviders";
export default function Language({
  path,
  text,
  setText,
  transfer,
}: AdvancedProps) {
  const [terms, saveTerms] = useLocal<GlossaryTerm[]>(
    "translation-glossary",
    [],
  );
  const [source, setSource] = useState("");
  const [target, setTarget] = useState("");
  const [language, setLanguage] = useState("Hindi");
  const [left, setLeft] = useState("groq");
  const [right, setRight] = useState("gemini");
  const [outputs, setOutputs] = useState<Record<string, string>>({});
  const [confirmed, setConfirmed] = useState(false);
  const { providers } = usePersonalProviders();
  const m = useMessage();
  if (path === "/translate/glossary")
    return (
      <section className="panel">
        <p>
          Terminology is sent with translations launched from this page or the
          provider-comparison page. Always review the provider’s output.
        </p>
        <label>
          Source term
          <input
            value={source}
            maxLength={100}
            onChange={(e) => setSource(e.target.value)}
          />
        </label>
        <label>
          Preferred translation
          <input
            value={target}
            maxLength={200}
            onChange={(e) => setTarget(e.target.value)}
          />
        </label>
        <button
          disabled={!source.trim() || !target.trim()}
          onClick={() => {
            saveTerms(
              [
                ...terms.filter((t) => t.source !== source),
                { source, target },
              ].slice(-50),
            );
            setSource("");
            setTarget("");
          }}
        >
          Save term
        </button>
        {terms.map((t) => (
          <div key={t.source}>
            {t.source} → {t.target}
            <button
              onClick={() =>
                saveTerms(terms.filter((v) => v.source !== t.source))
              }
            >
              Remove {t.source}
            </button>
          </div>
        ))}
        <Export value={terms} />
        <Import
          onData={(raw) => {
            if (
              !Array.isArray(raw) ||
              raw.length > 50 ||
              raw.some(
                (t) =>
                  typeof t.source !== "string" ||
                  !t.source ||
                  t.source.length > 100 ||
                  typeof t.target !== "string" ||
                  t.target.length > 200,
              )
            )
              throw Error("Invalid terminology file.");
            saveTerms(raw);
          }}
        />
        <Source text={text} setText={setText} />
        <label>
          Target language
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
          >
            {languageNames.map((l) => (
              <option key={l}>{l}</option>
            ))}
          </select>
        </label>
        <AIAction
          text={text}
          format="rewrite"
          extra={{ operation: "translate", language, terminology: terms }}
          label="Translate with terminology"
          onResult={(s) => setOutputs({ translation: s })}
        />
        <p className="output">{outputs.translation}</p>
      </section>
    );
  if (path === "/translate/detect") {
    const guess = detectScript(text);
    return (
      <section className="panel">
        <Source
          text={text}
          setText={(v) => {
            setText(v);
            setConfirmed(false);
          }}
        />
        <p>
          Script-based suggestion:{" "}
          {guess.count ? guess.language : "Not enough evidence"}. Script alone
          cannot distinguish Hindi from Marathi, or reliably identify mixed
          languages.
        </p>
        <label>
          Confirm source language
          <select
            value={language}
            onChange={(e) => {
              setLanguage(e.target.value);
              setConfirmed(false);
            }}
          >
            {languageNames.map((l) => (
              <option key={l}>{l}</option>
            ))}
          </select>
        </label>
        <button
          disabled={!text.trim()}
          onClick={() => {
            setConfirmed(true);
            sessionStorage.setItem("aurora.confirmed-language", language);
          }}
        >
          Confirm {language}
        </button>
        {confirmed && (
          <>
            <p>Confirmed source: {language}</p>
            <button onClick={() => transfer(text, "translate")}>
              Continue to translation
            </button>
          </>
        )}
      </section>
    );
  }
  const option = (
    value: string,
    onChange: (v: string) => void,
    label: string,
  ) => (
    <label>
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {["groq", "openrouter", "gemini"].map((v) => (
          <option key={v}>{v}</option>
        ))}
      </select>
    </label>
  );
  return (
    <section className="panel">
      <Source text={text} setText={setText} />
      <label>
        Target language
        <select
          value={language}
          onChange={(e) => {
            setLanguage(e.target.value);
            setOutputs({});
          }}
        >
          {languageNames.map((l) => (
            <option key={l}>{l}</option>
          ))}
        </select>
      </label>
      {option(left, setLeft, "First provider")}
      {option(right, setRight, "Second provider")}
      <p>
        Each button makes a separate personal-key request to the selected
        provider. No fallback is used. Compare meaning and terminology before
        choosing.
      </p>
      <div className="parallel-reader">
        {[left, right].map((name, i) => (
          <article key={i}>
            <h2>{name}</h2>
            {providers.find((p) => p.name === name && p.key) ? (
              <AIAction
                text={text}
                format="rewrite"
                extra={{
                  operation: "translate",
                  language,
                  terminology: terms,
                  providers: providers.filter((p) => p.name === name && p.key),
                }}
                label={`Translate using ${name}`}
                onResult={(s) => setOutputs({ ...outputs, [name]: s })}
              />
            ) : (
              <p>Add your {name} key in account settings.</p>
            )}
            <p className="output">{outputs[name]}</p>
            {outputs[name] && (
              <button onClick={() => transfer(outputs[name], "reader")}>
                Read this translation
              </button>
            )}
          </article>
        ))}
      </div>
      <Export value={{ language, outputs }} />
      <p role="status">{m.message}</p>
    </section>
  );
}
