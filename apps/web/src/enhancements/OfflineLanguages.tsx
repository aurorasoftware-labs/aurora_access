import { useFeatures } from "./state";
import { useEffect, useRef, useState } from "react";
import { localOCR } from "../documents";
import { downloadData, type TextProps } from "./common";
type Manifest = {
  engineBytes: number;
  engines: string[];
  languages: { code: string; name: string; path: string; bytes: number }[];
};
export default function OfflineLanguages({ setText, transfer }: TextProps) {
  const { config, saveConfig } = useFeatures();
  const [manifest, setManifest] = useState<Manifest | null>(null);
  const [installed, setInstalled] = useState<string[]>([]);
  const [code, setCode] = useState(config.ocrLanguage);
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const abort = useRef<AbortController | null>(null);
  async function refresh(value: Manifest) {
    if (!("caches" in window)) return;
    const present = [];
    for (const lang of value.languages)
      if (await caches.match(lang.path)) present.push(lang.code);
    setInstalled(present);
  }
  useEffect(() => {
    fetch("/ocr/packs.json")
      .then((r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then((value) => {
        setManifest(value);
        void refresh(value);
      })
      .catch(() => setStatus("Language pack manifest is unavailable."));
    return () => abort.current?.abort();
  }, []);
  async function prepare() {
    if (!manifest) return;
    setBusy(true);
    abort.current = new AbortController();
    try {
      if (!("caches" in window))
        throw Error("Offline caching is unavailable in this browser.");
      const lang = manifest.languages.find((l) => l.code === code)!;
      const cache = await caches.open("aurora-ocr-packs-v1");
      const assets = [...manifest.engines, lang.path];
      for (let i = 0; i < assets.length; i++) {
        setStatus(`Preparing OCR assets ${i + 1}/${assets.length}…`);
        if (await caches.match(assets[i])) continue;
        const response = await fetch(assets[i], {
          signal: abort.current.signal,
        });
        if (!response.ok) throw Error("An OCR asset could not be downloaded.");
        await cache.put(assets[i], response);
      }
      await refresh(manifest);
      setStatus(
        `${lang.name} and OCR engines prepared on this device. Offline use requires the production app's active service worker.`,
      );
    } catch (error) {
      setStatus((error as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function recognize() {
    if (!file) return;
    setBusy(true);
    abort.current = new AbortController();
    try {
      if (file.size > 5 * 1024 * 1024)
        throw Error("Choose a PNG/JPEG/WebP image up to 5 MB.");
      const output = await localOCR(
        file,
        setStatus,
        abort.current.signal,
        code,
      );
      setResult(output);
      setText(output);
      setStatus("Text extracted locally. Review OCR accuracy before use.");
    } catch (error) {
      setStatus((error as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="panel">
      <p>
        Prepare an OCR engine and language while online, then read images
        locally. No image is uploaded. Downloads consume device storage;
        browsers may evict cached data.
      </p>
      {manifest && (
        <>
          <label>
            OCR language
            <select
              value={code}
              onChange={(e) => {
                setCode(e.target.value);
                saveConfig({ ...config, ocrLanguage: e.target.value });
              }}
            >
              {manifest.languages.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.name} ·{" "}
                  {installed.includes(lang.code) ? "prepared" : "not prepared"}{" "}
                  · {(lang.bytes / 1048576).toFixed(1)} MB
                </option>
              ))}
            </select>
          </label>
          <p>
            Shared engine download: up to{" "}
            {(manifest.engineBytes / 1048576).toFixed(1)} MB, plus the selected
            language. Already cached files are reused.
          </p>
          <div className="actions">
            <button disabled={busy} onClick={prepare}>
              Prepare selected language offline
            </button>
            <button
              disabled={busy}
              onClick={async () => {
                const lang = manifest.languages.find((l) => l.code === code)!;
                for (const key of await caches.keys()) {
                  const cache = await caches.open(key);
                  await cache.delete(lang.path);
                }
                await refresh(manifest);
                setStatus(
                  "Selected language removed from browser caches. Shared engine files were retained.",
                );
              }}
            >
              Remove selected cached language
            </button>
          </div>
        </>
      )}
      <label>
        Image to read
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={(e) => setFile(e.target.files?.[0] || null)}
        />
      </label>
      <div className="actions">
        <button disabled={!file || busy} onClick={recognize}>
          Extract text on this device
        </button>
        {busy && <button onClick={() => abort.current?.abort()}>Cancel</button>}
      </div>
      <p role="status">{status}</p>
      {result && (
        <>
          <label>
            Extracted text
            <textarea
              value={result}
              onChange={(e) => setResult(e.target.value)}
            />
          </label>
          <button onClick={() => transfer(result, "reader")}>
            Read extracted text
          </button>
          <button onClick={() => downloadData(result, "aurora-ocr.txt")}>
            Export text
          </button>
        </>
      )}
    </section>
  );
}
