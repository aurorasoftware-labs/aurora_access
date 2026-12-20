import { useEffect, useRef, useState } from "react";
import { useFeatures } from "../enhancements/state";
import { subtitles } from "../../../../packages/shared";
import { parseTimedText } from "../../../../packages/shared/enhancements";
import { downloadData } from "../enhancements/common";
import { type AdvancedProps, Export } from "./common";
import { useMessage } from "./local";
export default function CaptionsExtra({ path }: AdvancedProps) {
  const { timeline, setTimeline } = useFeatures();
  const [index, setIndex] = useState(0);
  const [draft, setDraft] = useState("");
  const [threshold, setThreshold] = useState(0.75);
  const [confidence, setConfidence] = useState<Record<number, number>>({});
  const [token, setToken] = useState(
    () =>
      new URLSearchParams(location.search).get("channel") ||
      crypto.randomUUID(),
  );
  const [displayText, setDisplayText] = useState("");
  const [size, setSize] = useState(48);
  const [background, setBackground] = useState("black");
  const [active, setActive] = useState(false);
  const [consent, setConsent] = useState(false);
  const recognition = useRef<any>(null);
  const channel = useRef<BroadcastChannel | null>(null);
  const latest = useRef({ text: timeline.text, size, background });
  latest.current = { text: timeline.text, size, background };
  const m = useMessage();
  const display = new URLSearchParams(location.search).get("display") === "1";
  useEffect(() => {
    if (path !== "/captions/presentation" || !("BroadcastChannel" in window))
      return;
    const c = new BroadcastChannel("aurora-captions-" + token);
    channel.current = c;
    c.onmessage = (e) => {
      if (
        display &&
        e.data?.type === "captions" &&
        typeof e.data.text === "string" &&
        e.data.text.length <= 40000
      ) {
        setDisplayText(e.data.text);
        setSize(Math.max(24, Math.min(100, +e.data.size || 48)));
        setBackground(e.data.background === "navy" ? "navy" : "black");
      } else if (!display && e.data?.type === "ready")
        c.postMessage({ type: "captions", ...latest.current });
    };
    if (display) c.postMessage({ type: "ready" });
    return () => {
      c.close();
      channel.current = null;
    };
  }, [token, display, path]);
  useEffect(() => {
    if (!display)
      channel.current?.postMessage({
        type: "captions",
        text: timeline.text,
        size,
        background,
      });
  }, [timeline.text, size, background, display]);
  useEffect(() => () => recognition.current?.stop(), []);
  function saveCurrent() {
    if (timeline.segments[index])
      setTimeline({
        ...timeline,
        segments: timeline.segments.map((s, i) =>
          i === index ? { ...s, text: draft } : s,
        ),
        text: timeline.segments
          .map((s, i) => (i === index ? draft : s.text))
          .join(" "),
      });
  }
  function move(next: number) {
    saveCurrent();
    next = Math.max(0, Math.min(timeline.segments.length - 1, next));
    setIndex(next);
    setDraft(timeline.segments[next]?.text || "");
  }
  const importTranscript = (
    <label>
      Import SRT/VTT
      <input
        type="file"
        accept=".srt,.vtt"
        onChange={(e) =>
          m.run(async () => {
            const f = e.target.files?.[0];
            if (!f) return;
            if (f.size > 2000000) throw Error("Use a transcript up to 2 MB.");
            const segments = parseTimedText(await f.text());
            if (!segments.length || segments.length > 2000)
              throw Error("Use 1–2,000 segments.");
            setTimeline({
              ...timeline,
              segments,
              text: segments.map((s) => s.text).join(" "),
            });
            setIndex(0);
            setDraft(segments[0].text);
            setConfidence({});
          })
        }
      />
    </label>
  );
  if (path === "/captions/presentation") {
    if (display)
      return (
        <section
          className="caption-display"
          style={{
            background: background === "navy" ? "#10213f" : "#000",
            fontSize: size,
          }}
        >
          <h2>Live captions</h2>
          <p aria-live="polite">
            {displayText ||
              "Waiting for captions from the presentation control window…"}
          </p>
          <button
            onClick={() => document.documentElement.requestFullscreen?.()}
          >
            Full screen
          </button>
        </section>
      );
    return (
      <section className="panel">
        <p>
          Open a separate presentation window, then start captions here or type
          the text to display. The window uses a temporary same-origin channel.
          No provider keys are shared.
        </p>
        <button
          onClick={() => {
            const w = window.open(
              `/captions/presentation?display=1&channel=${encodeURIComponent(token)}`,
              "aurora-caption-display",
              "width=1000,height=650",
            );
            if (!w)
              m.setMessage("Allow this user-initiated popup in your browser.");
          }}
        >
          Open caption presentation window
        </button>
        <label>
          Caption size
          <input
            type="range"
            min={24}
            max={100}
            value={size}
            onChange={(e) => setSize(+e.target.value)}
          />
        </label>
        <label>
          Background
          <select
            value={background}
            onChange={(e) => setBackground(e.target.value)}
          >
            <option value="black">Black</option>
            <option value="navy">Navy</option>
          </select>
        </label>
        <label>
          Presentation text
          <textarea
            value={timeline.text}
            maxLength={40000}
            onChange={(e) => setTimeline({ ...timeline, text: e.target.value })}
          />
        </label>
        <label>
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => {
              setConsent(e.target.checked);
              if (!e.target.checked) {
                recognition.current?.stop();
                setActive(false);
              }
            }}
          />
          Participants agree to live captions; browser speech services may
          process audio.
        </label>
        <button
          disabled={!consent || active}
          onClick={() =>
            m.run(() => {
              const Recognition =
                (window as any).SpeechRecognition ||
                (window as any).webkitSpeechRecognition;
              if (!Recognition)
                throw Error(
                  "Live browser recognition is unavailable; type captions instead.",
                );
              const r = new Recognition();
              recognition.current = r;
              r.continuous = true;
              r.interimResults = false;
              let content = timeline.text;
              r.onresult = (e: any) => {
                for (let i = e.resultIndex; i < e.results.length; i++)
                  if (e.results[i].isFinal)
                    content = (content + " " + e.results[i][0].transcript)
                      .trim()
                      .slice(-40000);
                setTimeline({ ...timeline, text: content });
              };
              r.onerror = () => {
                setActive(false);
                m.setMessage("Microphone or speech recognition unavailable.");
              };
              r.onend = () => setActive(false);
              r.start();
              setActive(true);
            })
          }
        >
          Start live captions
        </button>
        <button
          disabled={!active}
          onClick={() => {
            recognition.current?.stop();
            setActive(false);
          }}
        >
          Stop microphone
        </button>
        <p role="status">{m.message}</p>
      </section>
    );
  }
  if (path === "/transcripts/quality")
    return (
      <section className="panel">
        {importTranscript}
        <p>
          Flags explicit uncertainty markers such as [inaudible], [unclear] and
          question marks. Real confidence scores are shown only when you import
          matching per-segment confidence metadata; no confidence is fabricated.
        </p>
        <label>
          Confidence threshold
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={threshold}
            onChange={(e) => setThreshold(+e.target.value)}
          />
        </label>
        <label>
          Import metadata JSON: array of segment index and confidence (0–1)
          <input
            type="file"
            accept=".json"
            onChange={(e) =>
              m.run(async () => {
                const f = e.target.files?.[0];
                if (!f) return;
                if (f.size > 200000) throw Error("Metadata too large.");
                const raw = JSON.parse(await f.text());
                if (
                  !Array.isArray(raw) ||
                  raw.length > 2000 ||
                  raw.some(
                    (v) =>
                      !Number.isInteger(v.index) ||
                      v.index < 0 ||
                      v.index >= timeline.segments.length ||
                      typeof v.confidence !== "number" ||
                      v.confidence < 0 ||
                      v.confidence > 1,
                  )
                )
                  throw Error("Invalid confidence metadata.");
                setConfidence(
                  Object.fromEntries(raw.map((v) => [v.index, v.confidence])),
                );
              })
            }
          />
        </label>
        {timeline.segments.map((s, i) => {
          const flag =
            /\[(inaudible|unclear)\]|\?/i.test(s.text) ||
            (confidence[i] !== undefined && confidence[i] < threshold);
          return (
            <article key={i} className={flag ? "finding" : "panel"}>
              <p>
                {flag ? "Review suggested" : "No marker detected"} ·{" "}
                {confidence[i] === undefined
                  ? "Confidence unavailable"
                  : `${Math.round(confidence[i] * 100)}% imported confidence`}
              </p>
              <label>
                Segment {i + 1}
                <textarea
                  value={s.text}
                  onChange={(e) =>
                    setTimeline({
                      ...timeline,
                      segments: timeline.segments.map((v, j) =>
                        j === i ? { ...v, text: e.target.value } : v,
                      ),
                      text: timeline.segments
                        .map((v, j) => (j === i ? e.target.value : v.text))
                        .join(" "),
                    })
                  }
                />
              </label>
            </article>
          );
        })}
        <button
          onClick={() =>
            downloadData(subtitles(timeline.segments), "reviewed.srt")
          }
        >
          Export reviewed SRT
        </button>
        <p role="status">{m.message}</p>
      </section>
    );
  return (
    <section className="panel">
      {importTranscript}
      <p>
        Ctrl+Alt+Down / Up: save and move to next / previous segment.
        Ctrl+Enter: save current correction. Changes remain in memory until
        exported.
      </p>
      <div
        onKeyDown={(e) => {
          if (
            e.ctrlKey &&
            e.altKey &&
            ["ArrowDown", "ArrowUp"].includes(e.key)
          ) {
            e.preventDefault();
            move(index + (e.key === "ArrowDown" ? 1 : -1));
          }
          if (e.ctrlKey && e.key === "Enter") {
            e.preventDefault();
            saveCurrent();
            m.setMessage("Correction saved in workspace.");
          }
        }}
      >
        <label>
          Choose segment
          <select value={index} onChange={(e) => move(+e.target.value)}>
            {timeline.segments.map((s, i) => (
              <option key={i} value={i}>
                {i + 1}: {s.text.slice(0, 60)}
              </option>
            ))}
          </select>
        </label>
        <label>
          Correction
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onFocus={() => {
              if (!draft) setDraft(timeline.segments[index]?.text || "");
            }}
          />
        </label>
        <button disabled={!timeline.segments.length} onClick={saveCurrent}>
          Save correction
        </button>
        <button disabled={index === 0} onClick={() => move(index - 1)}>
          Previous segment
        </button>
        <button
          disabled={index >= timeline.segments.length - 1}
          onClick={() => move(index + 1)}
        >
          Next segment
        </button>
      </div>
      <button
        onClick={() =>
          downloadData(subtitles(timeline.segments), "corrected.srt")
        }
      >
        Export corrected SRT
      </button>
      <Export value={timeline.segments} />
      <p role="status">{m.message}</p>
    </section>
  );
}
