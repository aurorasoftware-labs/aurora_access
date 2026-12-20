import { finalRoutes } from "../finish/core";
import { additionalRoutes } from "../advanced/core";
import { useState } from "react";
import { enhancementRoutes } from "../../../../packages/shared/enhancements";
import { useFeatures } from "./state";
export const destinations = [
  ...finalRoutes,
  ...[
    "reader",
    "vision",
    "captions",
    "simplify",
    "translate",
    "settings",
    "tools",
  ].map((name) => ["/" + name, name] as const),
  ...additionalRoutes.map(([path, title]) => [path, title] as const),
  ...enhancementRoutes.map(([path, title]) => [path, title] as const),
];
export default function ConfigTools({ path }: { path: string }) {
  const { config, saveConfig } = useFeatures();
  const [status, setStatus] = useState("");
  const [vocabulary, setVocabulary] = useState(config.vocabulary.join("\n"));
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [trigger, setTrigger] = useState("");
  const [destination, setDestination] = useState("/reader");
  function save(next: typeof config) {
    try {
      saveConfig(next);
      setStatus(
        "Saved on this device. No API keys or captured audio are stored here.",
      );
    } catch {
      setStatus(
        "Could not save these settings. Check the limits and browser storage.",
      );
    }
  }
  if (path === "/captions/vocabulary")
    return (
      <section className="panel">
        <p>
          One name or specialist phrase per line, up to 50 phrases. Supported
          browsers use contextual speech biasing; other browsers retain ordinary
          captions. Uploaded Groq audio transcription also receives the first
          1,000 vocabulary characters after processing consent.
        </p>
        <label>
          My speech vocabulary
          <textarea
            value={vocabulary}
            onChange={(e) => setVocabulary(e.target.value)}
            maxLength={4000}
          />
        </label>
        <button
          onClick={() =>
            save({
              ...config,
              vocabulary: [
                ...new Set(
                  vocabulary
                    .split(/\n/)
                    .map((s) => s.trim())
                    .filter(Boolean),
                ),
              ].slice(0, 50),
            })
          }
        >
          Save vocabulary
        </button>
        <p role="status">{status}</p>
      </section>
    );
  if (path === "/captions/corrections")
    return (
      <section className="panel">
        <p>
          Apply literal whole-word replacements to new captions and
          transcriptions. These corrections do not identify speakers or alter
          existing transcripts automatically.
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            save({
              ...config,
              corrections: [
                ...config.corrections.filter(
                  (c) => c.from.toLowerCase() !== from.trim().toLowerCase(),
                ),
                { from: from.trim(), to: to.trim() },
              ],
            });
            setFrom("");
            setTo("");
          }}
        >
          <label>
            Recognised phrase
            <input
              value={from}
              maxLength={80}
              required
              onChange={(e) => setFrom(e.target.value)}
            />
          </label>
          <label>
            Replace with
            <input
              value={to}
              maxLength={200}
              required
              onChange={(e) => setTo(e.target.value)}
            />
          </label>
          <button disabled={config.corrections.length >= 100}>
            Save correction
          </button>
        </form>
        <ul>
          {config.corrections.map((c) => (
            <li key={c.from}>
              {c.from} → {c.to}{" "}
              <button
                onClick={() =>
                  save({
                    ...config,
                    corrections: config.corrections.filter(
                      (v) => v.from !== c.from,
                    ),
                  })
                }
              >
                Remove {c.from}
              </button>
            </li>
          ))}
        </ul>
        <p role="status">{status}</p>
      </section>
    );
  if (path === "/settings/switch-control")
    return (
      <section className="panel">
        <p>
          Automatically scan visible buttons and links. Press your chosen switch
          key to activate the highlighted control. Escape always stops scanning.
          Text entry continues to use your device’s existing input method.
        </p>
        <label>
          Switch key
          <select
            value={config.switchKey}
            onChange={(e) =>
              save({ ...config, switchKey: e.target.value as "F8" | "F9" })
            }
          >
            <option>F8</option>
            <option>F9</option>
          </select>
        </label>
        <label>
          Scan interval {config.switchInterval} ms
          <input
            type="range"
            min={800}
            max={5000}
            step={100}
            value={config.switchInterval}
            onChange={(e) =>
              save({ ...config, switchInterval: +e.target.value })
            }
          />
        </label>
        <button
          onClick={() =>
            save({ ...config, switchEnabled: !config.switchEnabled })
          }
        >
          {config.switchEnabled
            ? "Stop switch scanning"
            : "Start switch scanning"}
        </button>
        <p role="status">{status}</p>
      </section>
    );
  const voice = path === "/settings/voice-commands";
  const mapping = voice ? config.voiceCommands : config.shortcuts;
  return (
    <section className="panel">
      <p>
        {voice
          ? "Custom phrases work when you explicitly enable voice navigation. They open the selected tool; they never execute scripts or start microphone capture by themselves."
          : "Use Alt+Shift+letter combinations. Shortcuts do not intercept typing fields. Your browser or operating system may reserve some combinations."}
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const key = voice ? trigger.trim().toLowerCase() : trigger.trim();
          if (!voice && !/^Alt\+Shift\+[A-Z]$/.test(key)) {
            setStatus("Use a shortcut such as Alt+Shift+R.");
            return;
          }
          save({
            ...config,
            [voice ? "voiceCommands" : "shortcuts"]: {
              ...mapping,
              [key]: destination,
            },
          });
          setTrigger("");
        }}
      >
        <label>
          {voice ? "Spoken phrase" : "Key combination"}
          <input
            value={trigger}
            required
            maxLength={80}
            placeholder={voice ? "open my glossary" : "Alt+Shift+G"}
            onChange={(e) => setTrigger(e.target.value)}
          />
        </label>
        <label>
          Open tool
          <select
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
          >
            {destinations.map(([url, title]) => (
              <option key={url} value={url}>
                {title}
              </option>
            ))}
          </select>
        </label>
        <button disabled={Object.keys(mapping).length >= 30}>
          Save {voice ? "voice command" : "shortcut"}
        </button>
      </form>
      <ul>
        {Object.entries(mapping).map(([key, target]) => (
          <li key={key}>
            {key} → {target}{" "}
            <button
              onClick={() => {
                const next = { ...mapping };
                delete next[key];
                save({
                  ...config,
                  [voice ? "voiceCommands" : "shortcuts"]: next,
                });
              }}
            >
              Remove {key}
            </button>
          </li>
        ))}
      </ul>
      <p role="status">{status}</p>
    </section>
  );
}
