import { useFeatures } from "./enhancements/state";
import { correctCaption } from "../../../packages/shared/enhancements";
import { PersonalKeyHint, usePersonalProviders } from "./PersonalProviders";
import { extractAudio } from "./audio";
import { SaveButton } from "./Library";
import { useEffect, useState, useRef } from "react";
import { subtitles, type Segment } from "../../../packages/shared";
export default function Media({
  transfer,
  initialFile,
  onFileChange,
}: {
  transfer: (text: string, to: string) => void;
  initialFile?: File | null;
  onFileChange?: (file: File | null) => void;
}) {
  const { config, setTimeline, timeline } = useFeatures();
  const { providers } = usePersonalProviders();
  const [file, setFile] = useState<File | null>(
    initialFile ?? timeline.file ?? null,
  );
  const [preview, setPreview] = useState("");
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [segments, setSegments] = useState<Segment[]>(
    initialFile && initialFile !== timeline.file ? [] : timeline.segments,
  );
  const [text, setText] = useState(
    initialFile && initialFile !== timeline.file ? "" : timeline.text,
  );
  const [time, setTime] = useState(0);
  const abort = useRef<AbortController | null>(null);
  const job = useRef<{ id: string; token: string } | null>(null);
  const [background, setBackground] = useState(false);
  const [credentialConsent, setCredentialConsent] = useState(false);
  useEffect(() => {
    setTimeline({ text, segments, file: file || undefined });
    onFileChange?.(file);
  }, [text, segments, file, setTimeline, onFileChange]);
  const timedValid =
    segments.length > 0 &&
    segments.every(
      (s, i) =>
        Number.isFinite(s.start) &&
        Number.isFinite(s.end) &&
        s.start >= 0 &&
        s.end > s.start &&
        (i === 0 || s.start >= segments[i - 1].end),
    );
  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  useEffect(() => () => abort.current?.abort(), []);
  function save(value: string, extension: string) {
    const u = URL.createObjectURL(new Blob([value], { type: "text/plain" }));
    const a = document.createElement("a");
    a.href = u;
    a.download = "aurora-transcript." + extension;
    a.click();
    setTimeout(() => URL.revokeObjectURL(u), 1000);
  }
  async function run() {
    if (!file) return;
    abort.current = new AbortController();
    setBusy(true);
    setStatus("Uploading and transcribing…");
    try {
      const data = new FormData();
      const upload = file.type.startsWith("video/")
        ? await extractAudio(file)
        : file;
      if (background && upload.size > 10 * 1024 * 1024)
        throw Error(
          "Background jobs support up to 10 MB of extracted audio. Use direct processing for larger files.",
        );
      data.append("file", upload);
      data.append("consent", "true");
      data.append("vocabulary", config.vocabulary.join(", ").slice(0, 1000));
      const personal = providers.find(
        (p) => p.name === "groq" && p.key && p.audioModel,
      );
      if (!personal)
        throw Error(
          "Add your Groq API key and transcription model on the account screen first.",
        );
      data.append("providerKey", personal.key);
      data.append("audioModel", personal.audioModel!);
      if (background)
        data.append("credentialConsent", String(credentialConsent));
      const r = await fetch(
        (import.meta.env.VITE_API_URL || "") +
          (background ? "/api/jobs" : "/api/transcribe"),
        { method: "POST", body: data, signal: abort.current.signal },
      );
      let output = await r.json();
      if (!r.ok) throw Error(output.error);
      if (background) {
        job.current = { id: output.id, token: output.token };
        while (true) {
          if (abort.current.signal.aborted)
            throw new DOMException("Cancelled", "AbortError");
          await new Promise((resolve) => setTimeout(resolve, 6000));
          const poll = await fetch("/api/jobs?id=" + job.current.id, {
            headers: { "X-Job-Token": job.current.token },
            signal: abort.current.signal,
          });
          const state = await poll.json();
          if (!poll.ok) throw Error(state.error);
          setStatus("Background job: " + state.status);
          if (state.status === "complete") {
            output = state.result;
            break;
          }
          if (["cancelled", "failed"].includes(state.status))
            throw Error(state.error || state.status);
        }
      }
      setText(correctCaption(output.text, config.corrections));
      setSegments(
        output.segments.map((segment: Segment) => ({
          ...segment,
          text: correctCaption(segment.text, config.corrections),
        })),
      );
      setStatus("AI-generated transcript ready. Review for errors.");
    } catch (e) {
      setStatus(
        (e as Error).name === "AbortError"
          ? "Cancelled."
          : (e as Error).message,
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className="page-title">
        <div>
          <div className="eyebrow">AURORA MEDIA</div>
          <h1>Make your media understandable.</h1>
          <p>Upload MP3, WAV, M4A, WebM or MP4 · max 20 MB · max 10 minutes.</p>
        </div>
      </div>
      <section className="panel">
        <p>
          Direct processing uses request memory. Optional background processing
          stores media and results temporarily for up to 30 minutes, then
          expires them. Cancellation is best effort once a provider request
          starts. Audio/video is sent to Groq for transcription after consent.
          Its retention terms apply. Video formats must contain a supported
          audio track.
        </p>
        <label>
          <input
            type="checkbox"
            checked={background}
            onChange={(e) => setBackground(e.target.checked)}
          />
          Use background queue (max 10 MB of audio; temporary 30 minute storage)
        </label>
        <PersonalKeyHint />
        {background && (
          <label>
            <input
              type="checkbox"
              checked={credentialConsent}
              onChange={(e) => setCredentialConsent(e.target.checked)}
            />
            I agree to temporary encrypted storage of my transcription key for
            this background job, for up to 30 minutes. It is removed from the
            job after completion or cancellation.
          </label>
        )}
        <label>
          Select media
          <input
            type="file"
            accept=".mp3,.wav,.m4a,.webm,.mp4"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              if (f.size > 20 * 1024 * 1024) {
                setStatus("Choose a file smaller than 20 MB.");
                return;
              }
              setFile(f);
              setText("");
              setSegments([]);
            }}
          />
        </label>
        {preview && (
          <video
            style={{ width: "100%", maxHeight: 350 }}
            controls
            src={preview}
            onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
            onLoadedMetadata={(e) => {
              if (e.currentTarget.duration > 600) {
                setStatus("Media exceeds the 10 minute limit.");
                setFile(null);
              }
            }}
          />
        )}
        <p className="caption-display" aria-live="off">
          {segments.find((s) => time >= s.start && time <= s.end)?.text ||
            "Timestamped caption preview"}
        </p>
        <label>
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
          />{" "}
          I have permission to process this media and agree to external provider
          processing.
        </label>
        <div className="actions">
          <button
            className="primary"
            disabled={
              !file || !consent || busy || (background && !credentialConsent)
            }
            onClick={run}
          >
            Transcribe media
          </button>
          {busy && (
            <button
              onClick={() => {
                abort.current?.abort();
                if (job.current)
                  void fetch("/api/jobs?id=" + job.current.id, {
                    method: "DELETE",
                    headers: { "X-Job-Token": job.current.token },
                  });
              }}
            >
              Cancel
            </button>
          )}
        </div>
        <p role="status">{status}</p>
        {text && (
          <>
            <SaveButton text={text} />
            <div className="actions">
              <button onClick={() => transfer(text, "reader")}>
                Read transcript
              </button>
              <button onClick={() => transfer(text, "simplify")}>
                Summarise or simplify
              </button>
              <button onClick={() => transfer(text, "translate")}>
                Translate transcript
              </button>
            </div>
            {segments.length > 0 && (
              <details>
                <summary>Edit timed captions</summary>
                <p>
                  Edit individual captions here to preserve subtitle timing.
                  Times are seconds.
                </p>
                {segments.map((segment, index) => (
                  <fieldset key={index}>
                    <legend>Caption {index + 1}</legend>
                    <label>
                      Start
                      <input
                        type="number"
                        min="0"
                        step="0.1"
                        value={segment.start}
                        onChange={(e) =>
                          setSegments((values) =>
                            values.map((s, i) =>
                              i === index
                                ? { ...s, start: +e.target.value }
                                : s,
                            ),
                          )
                        }
                      />
                    </label>
                    <label>
                      End
                      <input
                        type="number"
                        min="0"
                        step="0.1"
                        value={segment.end}
                        onChange={(e) =>
                          setSegments((values) =>
                            values.map((s, i) =>
                              i === index ? { ...s, end: +e.target.value } : s,
                            ),
                          )
                        }
                      />
                    </label>
                    <label>
                      Caption text
                      <textarea
                        value={segment.text}
                        onChange={(e) => {
                          const updated = segments.map((s, i) =>
                            i === index ? { ...s, text: e.target.value } : s,
                          );
                          setSegments(updated);
                          setText(updated.map((s) => s.text).join(" "));
                        }}
                      />
                    </label>
                  </fieldset>
                ))}
                {!timedValid && (
                  <p role="alert">
                    Correct negative, overlapping or reversed times before
                    exporting subtitles.
                  </p>
                )}
              </details>
            )}
            <label>
              Edit transcript
              <textarea
                value={text}
                onChange={(e) => {
                  setText(e.target.value);
                  setSegments([]);
                }}
              />
            </label>
            <p className="muted">
              Editing clears timed exports to prevent mismatched captions.
            </p>
            <div className="actions">
              <button onClick={() => save(text, "txt")}>Download TXT</button>
              <button
                disabled={!timedValid}
                onClick={() => save(subtitles(segments), "srt")}
              >
                Download SRT
              </button>
              <button
                disabled={!timedValid}
                onClick={() => save(subtitles(segments, true), "vtt")}
              >
                Download VTT
              </button>
            </div>
          </>
        )}
      </section>
    </>
  );
}
