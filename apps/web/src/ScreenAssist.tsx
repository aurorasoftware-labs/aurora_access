import { PersonalKeyHint, usePersonalProviders } from "./PersonalProviders";
import { useEffect, useRef, useState } from "react";
export default function ScreenAssist({
  transfer,
}: {
  transfer: (text: string, to: string) => void;
}) {
  const { providers } = usePersonalProviders();
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const controller = useRef<AbortController | null>(null);
  const busyRef = useRef(false);
  const [sharing, setSharing] = useState(false);
  const [consent, setConsent] = useState(false);
  const [automatic, setAutomatic] = useState(false);
  const [speak, setSpeak] = useState(false);
  const [status, setStatus] = useState("Screen sharing is off.");
  const [result, setResult] = useState("");
  const [busy, setBusy] = useState(false);
  const [question, setQuestion] = useState("");
  function stop() {
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    controller.current?.abort();
    setSharing(false);
    setAutomatic(false);
    setStatus("Screen sharing stopped.");
  }
  useEffect(
    () => () => {
      stream.current?.getTracks().forEach((t) => t.stop());
      controller.current?.abort();
      window.speechSynthesis?.cancel();
    },
    [],
  );
  async function start() {
    try {
      if (!navigator.mediaDevices?.getDisplayMedia)
        throw Error(
          "Screen sharing is unavailable in this browser. Use a supported desktop Chrome or Edge browser over HTTPS.",
        );
      const media = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: 1 },
        audio: false,
      });
      stream.current = media;
      media.getVideoTracks()[0].addEventListener("ended", stop);
      if (video.current) {
        video.current.srcObject = media;
        await video.current.play();
      }
      setSharing(true);
      setStatus(
        "Sharing is active. Only the window, tab or display you selected is accessible.",
      );
    } catch (e) {
      setStatus(
        (e as Error).name === "NotAllowedError"
          ? "Screen sharing was cancelled or denied."
          : (e as Error).message,
      );
    }
  }
  async function describe() {
    if (!video.current || !stream.current || busyRef.current || !consent)
      return;
    busyRef.current = true;
    setBusy(true);
    controller.current = new AbortController();
    try {
      const v = video.current;
      if (!v.videoWidth) throw Error("Waiting for the shared view. Try again.");
      const canvas = document.createElement("canvas");
      const scale = Math.min(1, 1600 / v.videoWidth);
      canvas.width = v.videoWidth * scale;
      canvas.height = v.videoHeight * scale;
      canvas.getContext("2d")!.drawImage(v, 0, 0, canvas.width, canvas.height);
      setStatus("Describing the current shared view…");
      const response = await fetch("/api/process", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.current.signal,
        body: JSON.stringify({
          operation: "vision",
          providers: providers.filter((p) => p.key),
          image: canvas.toDataURL("image/jpeg", 0.8),
          text:
            question ||
            "Describe this app screen in a useful reading order. Read important visible text and mention clearly visible controls. Do not infer hidden content.",
          mode: "Document description",
          consent: true,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw Error(data.error || "Description unavailable.");
      setResult(data.text);
      setStatus("AI-generated screen description. Verify important details.");
      if (speak && window.speechSynthesis) {
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(new SpeechSynthesisUtterance(data.text));
      }
    } catch (e) {
      setStatus(
        (e as Error).name === "AbortError"
          ? "Processing cancelled."
          : (e as Error).message,
      );
      setAutomatic(false);
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }
  useEffect(() => {
    if (!automatic || !sharing || !consent) return;
    const timer = setInterval(() => void describe(), 10000);
    return () => clearInterval(timer);
  }, [automatic, sharing, consent, question, speak]);
  return (
    <>
      <h1>Screen Assist</h1>
      <p>
        Understand a shared app window, browser tab or screen without taking or
        uploading screenshots yourself.
      </p>
      <section className="panel">
        <p>
          Choose exactly what to share in your browser’s picker. Screen sharing
          stays active until you stop it. Each description sends the current
          view to configured external AI providers; their retention terms apply.
          Hide passwords, personal messages and other private information first.
        </p>
        <div className="actions">
          <button className="primary" disabled={sharing} onClick={start}>
            Choose an app window or screen
          </button>
          <button disabled={!sharing} onClick={stop}>
            Stop sharing
          </button>
        </div>
        <p role="status">
          {sharing ? "● Screen sharing active. " : ""}
          {status}
        </p>
        <video
          ref={video}
          autoPlay
          muted
          playsInline
          aria-label="Preview of the view you chose to share"
          style={{
            display: sharing ? "block" : "none",
            maxHeight: 360,
            width: "100%",
            background: "#000",
            marginTop: 20,
          }}
        />
        <PersonalKeyHint />
        <label>
          What should Aurora focus on?
          <input
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            maxLength={1000}
            placeholder="Read the instructions in this app"
          />
        </label>
        <label>
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => {
              setConsent(e.target.checked);
              if (!e.target.checked) {
                setAutomatic(false);
                controller.current?.abort();
              }
            }}
          />
          I agree to send shared screen frames to configured AI providers when I
          request a description or enable continuous assistance.
        </label>
        <label>
          <input
            type="checkbox"
            checked={speak}
            onChange={(e) => setSpeak(e.target.checked)}
          />
          Read descriptions aloud using my device voice
        </label>
        <label>
          <input
            type="checkbox"
            checked={automatic}
            disabled={!sharing || !consent}
            onChange={(e) => setAutomatic(e.target.checked)}
          />
          Continuous assistance: describe every 10 seconds while sharing (uses
          provider quota)
        </label>
        <button disabled={!sharing || !consent || busy} onClick={describe}>
          {busy ? "Describing…" : "Describe the current view"}
        </button>
        <p className="muted">
          Browser sharing permissions and protected content can limit capture.
          This reads visible content; it cannot inspect hidden controls or
          operate other apps. Do not use descriptions for safety-critical
          decisions. Full operating-system integration requires a native
          companion.
        </p>
      </section>
      {result && (
        <section className="panel">
          <h2>Current screen description</h2>
          <p className="output">{result}</p>
          <div className="actions">
            <button onClick={() => transfer(result, "reader")}>
              Open in Reader
            </button>
            <button onClick={() => transfer(result, "simplify")}>
              Simplify
            </button>
            <button onClick={() => transfer(result, "translate")}>
              Translate
            </button>
            <button
              onClick={() =>
                navigator.clipboard
                  .writeText(result)
                  .then(() => setStatus("Description copied."))
                  .catch(() => setStatus("Select the text to copy it."))
              }
            >
              Copy
            </button>
          </div>
        </section>
      )}
    </>
  );
}
