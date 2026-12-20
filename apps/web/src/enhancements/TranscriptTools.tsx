import { useEffect, useRef, useState } from "react";
import { parseTimedText } from "../../../../packages/shared/enhancements";
import { subtitles, timestamp } from "../../../../packages/shared";
import { downloadData } from "./common";
import { useFeatures } from "./state";
export default function TranscriptTools({ path }: { path: string }) {
  const { timeline, setTimeline } = useFeatures();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [preview, setPreview] = useState("");
  const [track, setTrack] = useState("");
  const player = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (!timeline.file) {
      setPreview("");
      return;
    }
    const url = URL.createObjectURL(timeline.file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [timeline.file]);
  useEffect(() => {
    const labelled = timeline.segments.map((s) => ({
      ...s,
      text: s.speaker ? `${s.speaker}: ${s.text}` : s.text,
    }));
    const url = URL.createObjectURL(
      new Blob([subtitles(labelled, true)], { type: "text/vtt" }),
    );
    setTrack(url);
    return () => URL.revokeObjectURL(url);
  }, [timeline.segments]);
  const matched = timeline.segments.filter((s) =>
    `${s.speaker || ""} ${s.text}`.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <>
      <section className="panel">
        <p>
          Use the transcript already created in Captions/Media, or import
          SRT/VTT locally. Speaker names are manually assigned, never inferred
          from voices.
        </p>
        <label>
          Import timed transcript
          <input
            type="file"
            accept=".srt,.vtt"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              try {
                if (file.size > 2 * 1024 * 1024)
                  throw Error("Use a transcript up to 2 MB.");
                const segments = parseTimedText(await file.text());
                if (segments.length > 2000)
                  throw Error(
                    "Use a transcript with at most 2,000 timed segments.",
                  );
                if (!segments.length)
                  throw Error("No valid timed captions were found.");
                setTimeline({
                  ...timeline,
                  segments,
                  text: segments.map((s) => s.text).join(" "),
                });
                setStatus(`${segments.length} timed captions imported.`);
              } catch (error) {
                setStatus((error as Error).message);
              }
            }}
          />
        </label>
        <label>
          Optional local recording for playback
          <input
            type="file"
            accept="audio/*,video/*"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file && file.size <= 20 * 1024 * 1024)
                setTimeline({ ...timeline, file });
              else setStatus("Choose supported local media up to 20 MB.");
            }}
          />
        </label>
        {preview && (
          <video
            ref={player}
            src={preview}
            controls
            style={{ width: "100%", maxHeight: 300 }}
          >
            <track
              src={track}
              kind="captions"
              label="Edited captions"
              srcLang="en"
              default
            />
          </video>
        )}
        <label>
          Search transcript
          <input value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
        <p role="status">{status || `${matched.length} matching segments`}</p>
        <div className="actions">
          <button
            disabled={!timeline.segments.length}
            onClick={() =>
              downloadData(
                subtitles(
                  timeline.segments.map((s) => ({
                    ...s,
                    text: s.speaker ? `${s.speaker}: ${s.text}` : s.text,
                  })),
                ),
                "aurora-labelled-captions.srt",
              )
            }
          >
            Export labelled SRT
          </button>
          <button
            disabled={!timeline.text}
            onClick={() =>
              downloadData(
                timeline.segments
                  .map((s) => `${s.speaker ? `${s.speaker}: ` : ""}${s.text}`)
                  .join("\n"),
                "aurora-transcript.txt",
              )
            }
          >
            Export transcript
          </button>
        </div>
      </section>
      {matched.length > 500 && (
        <p>
          Showing the first 500 of {matched.length} matches. Narrow your search
          to see later segments.
        </p>
      )}
      {matched.slice(0, 500).map((segment) => {
        const i = timeline.segments.indexOf(segment);
        return (
          <article className="panel" key={i}>
            <h2>
              Segment {i + 1} · {timestamp(segment.start, true)}
            </h2>
            <p>
              {segment.speaker && <strong>{segment.speaker}: </strong>}
              {segment.text}
            </p>
            {path === "/transcripts/speakers" && (
              <label>
                Speaker label
                <input
                  value={segment.speaker || ""}
                  maxLength={80}
                  placeholder="e.g. Lecturer"
                  onChange={(e) =>
                    setTimeline({
                      ...timeline,
                      segments: timeline.segments.map((s, j) =>
                        j === i ? { ...s, speaker: e.target.value } : s,
                      ),
                    })
                  }
                />
              </label>
            )}
            <button
              disabled={!preview}
              onClick={() => {
                if (player.current) {
                  player.current.currentTime = segment.start;
                  void player.current
                    .play()
                    .catch(() => setStatus("Press Play on the media control."));
                }
              }}
            >
              Play from {timestamp(segment.start, true)}
            </button>
          </article>
        );
      })}
      {!timeline.segments.length && (
        <section className="panel">
          <h2>Untimed transcript</h2>
          <p>
            {timeline.text ||
              "Generate a transcript in Captions/Media or import an SRT/VTT file."}
          </p>
        </section>
      )}
    </>
  );
}
