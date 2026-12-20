import { emitReceipt } from "../finish/tracking";
import { applyPronunciations } from "./core";
import { useEffect, useState } from "react";
import { auth } from "../auth";
export function scope() {
  return auth?.currentUser?.uid || "guest";
}
export function localKey(name: string) {
  return `aurora.extra.${scope()}.${name}`;
}
export function preparePrivateSession() {
  const uid = scope(),
    marker = "aurora.extra-session." + uid;
  let session = sessionStorage.getItem(marker);
  if (!session) {
    session = crypto.randomUUID();
    sessionStorage.setItem(marker, session);
    const previous = localStorage.getItem(marker);
    const key = localKey("session-only");
    if (previous && localStorage.getItem(key) === "true")
      Object.keys(localStorage)
        .filter((k) => k.startsWith(localKey("")) && k !== key)
        .forEach((k) => localStorage.removeItem(k));
  }
  localStorage.setItem(marker, session);
}
export function readLocal<T>(name: string, fallback: T): T {
  try {
    preparePrivateSession();
    return (
      JSON.parse(localStorage.getItem(localKey(name)) || "null") ?? fallback
    );
  } catch {
    return fallback;
  }
}
export function useLocal<T>(name: string, fallback: T) {
  const [value, setValue] = useState<T>(() => readLocal(name, fallback));
  function save(next: T) {
    const raw = JSON.stringify(next);
    if (raw.length > 1500000)
      throw Error(
        "Local collection is too large. Export or remove older entries.",
      );
    localStorage.setItem(localKey(name), raw);
    setValue(next);
    emitReceipt({
      operation: "Saved optional device data",
      destination: "device",
      status: "completed",
      characters: raw.length,
      storage: "Explicit device save; remains until removed or session cleanup",
    });
    window.dispatchEvent(new Event("aurora-extra-change"));
  }
  return [value, save] as const;
}
export function useMessage() {
  const [message, setMessage] = useState("");
  async function run(action: () => unknown | Promise<unknown>) {
    try {
      await action();
    } catch (e) {
      setMessage((e as Error).message);
    }
  }
  return { message, setMessage, run };
}
export function useObjectURL(file: Blob | undefined) {
  const [url, setURL] = useState("");
  useEffect(() => {
    if (!file) {
      setURL("");
      return;
    }
    const u = URL.createObjectURL(file);
    setURL(u);
    return () => URL.revokeObjectURL(u);
  }, [file]);
  return url;
}
export function speak(text: string, rate = 1) {
  if (!window.speechSynthesis) throw Error("Device speech is unavailable.");
  window.speechSynthesis.cancel();
  const terms = readLocal<{ from: string; to: string }[]>("pronunciation", []);
  text = applyPronunciations(text, terms).text;
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = rate;
  try {
    const p = JSON.parse(localStorage.getItem("aurora.preferences") || "{}");
    utterance.lang = p.language || "en-IN";
    utterance.voice =
      speechSynthesis.getVoices().find((v) => v.voiceURI === p.voice) || null;
  } catch {}
  window.speechSynthesis.speak(utterance);
}
export function useStopSpeech() {
  useEffect(() => () => window.speechSynthesis?.cancel(), []);
}
