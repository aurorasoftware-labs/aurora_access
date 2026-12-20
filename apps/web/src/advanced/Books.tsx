import { useRef, useState, useMemo } from "react";
import { parseBook, type BookChapter } from "./book-archive";
import {
  useLocal,
  useMessage,
  speak,
  useStopSpeech,
  useObjectURL,
} from "./local";
import { type AdvancedProps } from "./common";
export default function Books({ path, transfer }: AdvancedProps) {
  const [chapters, setChapters] = useState<BookChapter[]>([]);
  const [index, setIndex] = useState(0);
  const [title, setTitle] = useState("");
  const [size, setSize] = useState(20);
  const [marks, saveMarks] = useLocal<
    { book: string; chapter: number; title: string }[]
  >("bookmarks", []);
  const audio = useRef<HTMLAudioElement>(null);
  const m = useMessage();
  useStopSpeech();
  const chapter = chapters[index];
  const mediaBlob = useMemo(
    () =>
      chapter?.audio
        ? new Blob([new Uint8Array(chapter.audio)], {
            type: chapter.audioName?.endsWith(".mp3")
              ? "audio/mpeg"
              : chapter.audioName?.endsWith(".wav")
                ? "audio/wav"
                : chapter.audioName?.endsWith(".ogg")
                  ? "audio/ogg"
                  : "audio/mp4",
          })
        : undefined,
    [chapter],
  );
  const media = useObjectURL(mediaBlob);
  return (
    <section className="panel">
      <p>
        {path === "/reader/daisy"
          ? "Reads unencrypted DAISY 2/3 ZIP packages with SMIL text/audio sections, including clip timing and page labels where supplied."
          : "Reads unencrypted EPUB spine chapters as safe text; embedded scripts and remote resources are never rendered."}{" "}
        Books stay in memory; bookmarks store only book name and section. Reopen
        the same local book to resume.
      </p>
      <label>
        Open {path === "/reader/daisy" ? "DAISY ZIP" : "EPUB"}
        <input
          type="file"
          accept={path === "/reader/daisy" ? ".zip" : ".epub"}
          onChange={(e) =>
            m.run(async () => {
              const f = e.target.files?.[0];
              if (!f) return;
              if (f.size > 20000000) throw Error("Use a book up to 20 MB.");
              const list = parseBook(
                new Uint8Array(await f.arrayBuffer()),
                path === "/reader/daisy",
              );
              setChapters(list);
              setTitle(f.name);
              setIndex(
                Math.min(
                  list.length - 1,
                  marks.find((b) => b.book === f.name)?.chapter || 0,
                ),
              );
              m.setMessage(`${list.length} readable sections opened locally.`);
            })
          }
        />
      </label>
      {chapter && (
        <>
          <h2>{title}</h2>
          <label>
            Chapter / section
            <select value={index} onChange={(e) => setIndex(+e.target.value)}>
              {chapters.map((c, i) => (
                <option key={i} value={i}>
                  {i + 1}. {c.page ? `Page ${c.page}: ` : ""}
                  {c.title}
                </option>
              ))}
            </select>
          </label>
          <label>
            Reading size
            <input
              type="range"
              min={16}
              max={36}
              value={size}
              onChange={(e) => setSize(+e.target.value)}
            />
          </label>
          <div className="actions">
            <button disabled={index === 0} onClick={() => setIndex(index - 1)}>
              Previous section
            </button>
            <button
              disabled={index === chapters.length - 1}
              onClick={() => setIndex(index + 1)}
            >
              Next section
            </button>
            <button
              onClick={() => {
                saveMarks(
                  [
                    ...marks.filter((b) => b.book !== title),
                    { book: title, chapter: index, title: chapter.title },
                  ].slice(-50),
                );
                m.setMessage("Section bookmark saved on this device.");
              }}
            >
              Bookmark section
            </button>
            <button onClick={() => m.run(() => speak(chapter.text))}>
              Read section aloud
            </button>
            <button onClick={() => speechSynthesis?.cancel()}>
              Stop speech
            </button>
            <button onClick={() => transfer(chapter.text, "reader")}>
              Open section in Reader
            </button>
          </div>
          <h3>{chapter.title}</h3>
          <p className="output" style={{ fontSize: size }}>
            {chapter.text}
          </p>
          {media && (
            <audio
              key={index}
              ref={audio}
              src={media}
              controls
              onLoadedMetadata={() => {
                if (audio.current)
                  audio.current.currentTime = chapter.start || 0;
              }}
              onTimeUpdate={() => {
                if (
                  audio.current &&
                  chapter.end &&
                  audio.current.currentTime >= chapter.end
                ) {
                  audio.current.pause();
                  audio.current.currentTime = chapter.start || 0;
                }
              }}
            />
          )}
        </>
      )}
      <p role="status">{m.message}</p>
    </section>
  );
}
