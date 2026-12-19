import LiveDemo from "./LiveDemo";
import { useState } from "react";
import { Link } from "react-router-dom";
export default function Demo({
  openMedia,
}: {
  openMedia: (file: File) => void;
}) {
  const [status, setStatus] = useState("");
  return (
    <>
      <h1>A guided accessibility demonstration</h1>
      <LiveDemo />
      <section className="panel">
        <h2>Synthetic audio and video inputs</h2>
        <audio
          controls
          src="/samples/lesson.wav"
          aria-label="Synthetic classroom speech sample"
        />
        <div className="actions">
          <button
            onClick={async () => {
              try {
                const r = await fetch("/samples/lesson.wav");
                openMedia(
                  new File([await r.blob()], "lesson.wav", {
                    type: "audio/wav",
                  }),
                );
              } catch {
                setStatus("Audio sample unavailable.");
              }
            }}
          >
            Open speech sample in Media
          </button>
          <button
            onClick={async () => {
              try {
                setStatus("Generating a real synthetic video locally…");
                const { syntheticVideo } = await import("./demo-media");
                const file = await syntheticVideo();
                openMedia(file);
              } catch (e) {
                setStatus((e as Error).message);
              }
            }}
          >
            Generate sample video and open Media
          </button>
        </div>
        <p>
          All supplied educational content is synthetic. These are sample
          inputs, never simulated live AI responses.
        </p>
        <ol>
          <li>
            <Link to="/vision">
              Vision: describe the synthetic plant diagram.
            </Link>
            <p>
              <a href="/samples/plant.svg" download>
                Download the sample diagram
              </a>{" "}
              · save it as PNG for Vision upload.
            </p>
            <img
              src="/samples/plant.svg"
              width="320"
              alt="Synthetic diagram: sunlight, water and carbon dioxide enter a plant; oxygen leaves it."
            />
          </li>
          <li>
            <Link to="/classroom">
              Classroom: open synthetic science notes, then read, simplify and
              translate them.
            </Link>
          </li>
          <li>
            <Link to="/captions">
              Captions: explicitly start the microphone with a consenting
              speaker.
            </Link>
          </li>
          <li>
            <Link to="/audit">
              Audit: load the example markup, then run static and axe-core
              checks.
            </Link>
          </li>
          <li>
            <Link to="/settings">
              Settings: try accessibility presets, keyboard focus and text
              resizing.
            </Link>
          </li>
        </ol>
        <button
          onClick={() =>
            document.documentElement
              .requestFullscreen()
              .catch(() => setStatus("Full screen unavailable."))
          }
        >
          Presentation full screen
        </button>
        <p role="status">{status}</p>
        <p>
          If an AI provider is unavailable, show the real error and use the
          local Reader or audit. Do not call cached examples live output.
        </p>
      </section>
    </>
  );
}
