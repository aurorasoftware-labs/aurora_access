import { useState } from "react";
import { subtitles } from "../../../../packages/shared";
import { parseTimedText } from "../../../../packages/shared/enhancements";
import { useFeatures } from "../enhancements/state";
import { Consent, downloadData, useAI } from "../enhancements/common";
import { languageNames } from "../advanced/core";
import { translatedSegments } from "./core";
import { useMessage } from "../advanced/local";
export default function SubtitleTranslate() {
  const { timeline } = useFeatures();
  const [segments, setSegments] = useState(timeline.segments);
  const [translation, setTranslation] = useState<typeof segments>([]);
  const [language, setLanguage] = useState("Hindi");
  const [consent, setConsent] = useState(false);
  const [reviewed, setReviewed] = useState(false);
  const ai = useAI();
  const m = useMessage();
  const input = JSON.stringify({
    segments: segments.map((s, id) => ({ id, text: s.text })),
  });
  return (
    <section className="panel">
      <p>
        Translate up to 100 timed segments per request. The server checks
        segment IDs; the client keeps your original start/end times and speaker
        labels. Review wording and caption lengths before exporting.
      </p>
      <button
        onClick={() => {
          setSegments(timeline.segments);
          setTranslation([]);
          setReviewed(false);
        }}
      >
        Use current workspace transcript
      </button>
      <label>
        Import SRT or VTT
        <input
          type="file"
          accept=".srt,.vtt"
          disabled={ai.busy}
          onChange={(e) =>
            m.run(async () => {
              const f = e.target.files?.[0];
              if (!f) return;
              if (f.size > 2000000) throw Error("Use a transcript up to 2 MB.");
              const list = parseTimedText(await f.text());
              if (!list.length || list.length > 100)
                throw Error(
                  "Choose 1–100 segments. Split larger transcripts first.",
                );
              setSegments(list);
              setTranslation([]);
              setReviewed(false);
            })
          }
        />
      </label>
      <label>
        Target language
        <select
          value={language}
          disabled={ai.busy}
          onChange={(e) => {
            setLanguage(e.target.value);
            setTranslation([]);
            setReviewed(false);
          }}
        >
          {languageNames.map((l) => (
            <option key={l}>{l}</option>
          ))}
        </select>
      </label>
      <p>
        {segments.length} segments · {input.length}/40,000 request characters
      </p>
      <Consent
        value={consent}
        onChange={(v) => {
          setConsent(v);
          if (!v) ai.cancel();
        }}
      />
      <button
        disabled={
          !consent ||
          ai.busy ||
          !segments.length ||
          segments.length > 100 ||
          input.length > 40000
        }
        onClick={() =>
          m.run(async () => {
            const raw = await ai.generate(input, "subtitle-translate", {
              operation: "simplify",
              language,
            });
            setTranslation(translatedSegments(segments, JSON.parse(raw)));
            setReviewed(false);
          })
        }
      >
        Translate while preserving timestamps
      </button>
      {ai.busy && <button onClick={ai.cancel}>Cancel</button>}
      {translation.map((s, i) => (
        <article className="finding" key={i}>
          <p>
            {s.start.toFixed(3)} → {s.end.toFixed(3)} seconds
          </p>
          <p>{segments[i].text}</p>
          <label>
            Translated segment {i + 1}
            <textarea
              value={s.text}
              maxLength={5000}
              onChange={(e) => {
                setTranslation(
                  translation.map((v, j) =>
                    j === i ? { ...v, text: e.target.value } : v,
                  ),
                );
                setReviewed(false);
              }}
            />
          </label>
        </article>
      ))}
      <label>
        <input
          type="checkbox"
          checked={reviewed}
          onChange={(e) => setReviewed(e.target.checked)}
        />
        I reviewed the translated captions
      </label>
      <button
        disabled={!reviewed || !translation.length}
        onClick={() =>
          downloadData(subtitles(translation), "translated-captions.srt")
        }
      >
        Download translated SRT
      </button>
      <button
        disabled={!reviewed || !translation.length}
        onClick={() =>
          downloadData(subtitles(translation, true), "translated-captions.vtt")
        }
      >
        Download translated VTT
      </button>
      <p role="status">{m.message || ai.status}</p>
    </section>
  );
}
