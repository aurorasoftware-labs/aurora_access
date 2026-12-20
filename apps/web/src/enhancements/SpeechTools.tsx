import { useEffect, useRef, useState } from "react";
import type { Recognition } from "../App";
import { usePersonalProviders } from "../PersonalProviders";
import { correctCaption } from "../../../../packages/shared/enhancements";
import { Consent, downloadData, useAI, type TextProps } from "./common";
import { useFeatures } from "./state";
type Pair = { id: string; source: string; translated: string };
export default function SpeechTools({
  path,
  text,
  setText,
}: { path: string } & TextProps) {
  const [consent, setConsent] = useState(false);
  const [language, setLanguage] = useState("Hindi");
  const [spoken, setSpoken] = useState("en-IN");
  const [recording, setRecording] = useState(false);
  const [pairs, setPairs] = useState<Pair[]>([]);
  const [voice, setVoice] = useState("troy");
  const [audio, setAudio] = useState<Blob | null>(null);
  const [url, setUrl] = useState("");
  const [status, setStatus] = useState("");
  const [exportBusy, setExportBusy] = useState(false);
  const { providers } = usePersonalProviders();
  const { config } = useFeatures();
  const ai = useAI();
  const sr = useRef<Recognition | null>(null);
  const queue = useRef<Pair[]>([]);
  const translating = useRef(false);
  const enabled = useRef(false);
  const latest = useRef({ generate: ai.generate, language });
  latest.current = { generate: ai.generate, language };
  const abort = useRef<AbortController | null>(null);
  useEffect(() => {
    if (!consent) {
      enabled.current = false;
      sr.current?.stop();
      setRecording(false);
      abort.current?.abort();
      ai.cancel();
    }
  }, [consent]);
  useEffect(() => {
    if (!audio) return;
    const value = URL.createObjectURL(audio);
    setUrl(value);
    return () => URL.revokeObjectURL(value);
  }, [audio]);
  useEffect(() => {
    const timer = setInterval(async () => {
      if (!enabled.current || translating.current || !queue.current.length)
        return;
      const pair = queue.current.shift()!;
      translating.current = true;
      try {
        const translated = await latest.current.generate(
          pair.source,
          "rewrite",
          { operation: "translate", language: latest.current.language },
        );
        setPairs((values) =>
          values.map((p) => (p.id === pair.id ? { ...p, translated } : p)),
        );
      } catch (error) {
        enabled.current = false;
        queue.current.unshift(pair);
        setStatus(
          (error as Error).message + " Use Resume translations when ready.",
        );
      } finally {
        translating.current = false;
      }
    }, 5000);
    return () => {
      clearInterval(timer);
      enabled.current = false;
      sr.current?.abort();
      abort.current?.abort();
      ai.cancel();
    };
  }, []);
  function start() {
    try {
      const C =
        (
          window as unknown as {
            SpeechRecognition?: new () => Recognition;
            webkitSpeechRecognition?: new () => Recognition;
          }
        ).SpeechRecognition ||
        (
          window as unknown as {
            webkitSpeechRecognition?: new () => Recognition;
          }
        ).webkitSpeechRecognition;
      if (!C)
        throw Error(
          "Live recognition is unavailable in this browser. Use Media transcription instead.",
        );
      const recognition = new C();
      sr.current = recognition;
      recognition.lang = spoken;
      recognition.continuous = true;
      recognition.interimResults = false;
      recognition.onresult = (event) => {
        for (let i = event.resultIndex; i < event.results.length; i++)
          if (event.results[i].isFinal) {
            const source = correctCaption(
              event.results[i][0].transcript,
              config.corrections,
            ).trim();
            if (!source) continue;
            const pair = { id: crypto.randomUUID(), source, translated: "" };
            setPairs((values) => [...values, pair]);
            queue.current.push(pair);
            if (queue.current.length >= 8) {
              recognition.stop();
              setStatus(
                "Listening paused so translation can catch up. All recognised segments are retained.",
              );
            }
          }
      };
      recognition.onerror = (event) => {
        setStatus("Captioning stopped: " + event.error);
        setRecording(false);
      };
      recognition.onend = () => setRecording(false);
      recognition.start();
      enabled.current = true;
      setRecording(true);
      setStatus(
        "Microphone active. Translation runs at most once every five seconds and may lag speech.",
      );
    } catch (error) {
      setStatus((error as Error).message);
    }
  }
  async function exportAudio() {
    setExportBusy(true);
    setAudio(null);
    abort.current = new AbortController();
    try {
      const groq = providers.find((p) => p.name === "groq" && p.key);
      if (!groq) throw Error("Add your personal Groq API key first.");
      const response = await fetch("/api/speech", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: abort.current.signal,
        body: JSON.stringify({ text, voice, key: groq.key, consent: true }),
      });
      if (!response.ok) {
        const data = await response.json();
        throw Error(data.error);
      }
      setAudio(await response.blob());
      setStatus("Actual generated WAV audio is ready.");
    } catch (error) {
      setStatus((error as Error).message);
    } finally {
      setExportBusy(false);
    }
  }
  if (path === "/speech/export")
    return (
      <section className="panel">
        <p>
          Generate a downloadable English WAV clip using your Groq key and
          Orpheus. The provider currently limits a request to 200 characters.
          Browser-native Reader voices remain available for longer text, but
          cannot be exported by this feature.
        </p>
        <label>
          Speech text · {text.length}/200 characters
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={200}
          />
        </label>
        <label>
          Voice
          <select value={voice} onChange={(e) => setVoice(e.target.value)}>
            {["troy", "autumn", "diana", "hannah", "austin", "daniel"].map(
              (v) => (
                <option key={v}>{v}</option>
              ),
            )}
          </select>
        </label>
        <Consent value={consent} onChange={setConsent} />
        <div className="actions">
          <button
            disabled={
              !consent || exportBusy || !text.trim() || text.length > 200
            }
            onClick={exportAudio}
          >
            Generate downloadable speech
          </button>
          {exportBusy && (
            <button onClick={() => abort.current?.abort()}>Cancel</button>
          )}
        </div>
        <p role="status">{status}</p>
        {audio && (
          <>
            <audio src={url} controls />
            <button onClick={() => downloadData(audio, "aurora-speech.wav")}>
              Download WAV
            </button>
          </>
        )}
      </section>
    );
  return (
    <>
      <section className="panel">
        <p>
          Live speech uses your browser’s recognition service. Translation sends
          recognised text to your own AI providers after consent. Ask
          participants before recording. Translations may be delayed or
          incorrect.
        </p>
        <div className="settings-grid">
          <label>
            Spoken language
            <select
              value={spoken}
              disabled={recording}
              onChange={(e) => setSpoken(e.target.value)}
            >
              {[
                "en-IN",
                "hi-IN",
                "mr-IN",
                "gu-IN",
                "ta-IN",
                "te-IN",
                "bn-IN",
              ].map((l) => (
                <option key={l}>{l}</option>
              ))}
            </select>
          </label>
          <label>
            Translate into
            <select
              value={language}
              disabled={recording}
              onChange={(e) => setLanguage(e.target.value)}
            >
              {[
                "English",
                "Hindi",
                "Marathi",
                "Gujarati",
                "Tamil",
                "Telugu",
                "Bengali",
              ].map((l) => (
                <option key={l}>{l}</option>
              ))}
            </select>
          </label>
        </div>
        <Consent value={consent} onChange={setConsent} />
        <div className="actions">
          <button
            disabled={!consent || recording || !providers.some((p) => p.key)}
            onClick={start}
          >
            Start bilingual captions
          </button>
          <button
            onClick={() => {
              sr.current?.stop();
              enabled.current = false;
              ai.cancel();
              setRecording(false);
              setStatus(
                "Microphone and translation stopped. Pending recognised text is retained.",
              );
            }}
          >
            Stop microphone and translation
          </button>
          <button
            disabled={!consent || !queue.current.length}
            onClick={() => {
              enabled.current = true;
              setStatus(
                "Resuming pending translations without starting the microphone.",
              );
            }}
          >
            Resume translations
          </button>
          <button
            disabled={!pairs.length}
            onClick={() =>
              downloadData(
                pairs
                  .map(
                    (p) => `${p.source}\n${p.translated || "[Not translated]"}`,
                  )
                  .join("\n\n"),
                "aurora-bilingual-captions.txt",
              )
            }
          >
            Export both languages
          </button>
        </div>
        <p role="status">
          {recording ? "Microphone active. " : "Microphone off. "}
          {status}
        </p>
      </section>
      {pairs.map((pair, i) => (
        <section className="panel parallel-reading" key={pair.id}>
          <div>
            <h2>Original · {i + 1}</h2>
            <p>{pair.source}</p>
          </div>
          <div>
            <h2>Translation · {i + 1}</h2>
            <p>{pair.translated || "Waiting for translation"}</p>
          </div>
        </section>
      ))}
    </>
  );
}
