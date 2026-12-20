import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { defaults, preferences } from "../../../packages/shared";
import { PersonalKeys, usePersonalProviders } from "./PersonalProviders";
import PreferredVoice from "./PreferredVoice";
import { auth } from "./auth";
import { savePreferences } from "./storage";
import { loadProfile, saveProfile } from "./advanced/cloud";
export default function Onboarding({
  prefs = defaults,
  setPrefs,
  onComplete,
}: {
  prefs?: typeof defaults;
  setPrefs: (p: typeof defaults) => void;
  onComplete?: () => void;
}) {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [name, setName] = useState(auth?.currentUser?.displayName || "");
  const [purpose, setPurpose] = useState("Everyday use");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const { providers } = usePersonalProviders();
  const [history, setHistory] = useState(
    localStorage.getItem("aurora.history") === "enabled",
  );
  useEffect(() => {
    if (auth?.currentUser)
      void loadProfile()
        .then((p) => {
          if (p) {
            setName(p.name);
            setPurpose(p.purpose);
          }
        })
        .catch(() =>
          setMessage(
            "Profile could not be loaded. You can retry saving at the end.",
          ),
        );
  }, []);
  const steps = [
    "Your profile",
    "Text and display",
    "Speech and captions",
    "Privacy",
    "AI connections",
    "Review",
  ];
  function change(p: Partial<typeof defaults>) {
    setPrefs(preferences({ ...prefs, ...p }));
  }
  async function finish() {
    setBusy(true);
    setMessage("");
    try {
      if (auth?.currentUser) {
        await savePreferences(prefs);
        await saveProfile({
          name,
          purpose,
          language: prefs.language,
          setupComplete: true,
        });
      } else localStorage.setItem("aurora.guest-setup", "true");
      localStorage.setItem("aurora.history", history ? "enabled" : "disabled");
      onComplete?.();
      navigate("/tools", { replace: true });
    } catch (e) {
      setMessage(
        (e as Error).message +
          " Your settings are still available in this tab. Retry to complete setup.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <h1>Set up your Aurora workspace</h1>
      <section className="panel">
        <p>
          Step {step + 1} of {steps.length}: {steps[step]}. You can change these
          settings later. No disability details are required.
        </p>
        <progress
          value={step + 1}
          max={steps.length}
          aria-label="Setup progress"
        />
        {step === 0 && (
          <>
            <label>
              Display name
              <input
                value={name}
                maxLength={80}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
            <label>
              Main use
              <select
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
              >
                {[
                  "Everyday use",
                  "Study",
                  "Work",
                  "Reading",
                  "Communication",
                  "Other",
                ].map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
          </>
        )}
        {step === 1 && (
          <>
            <label>
              Text size: {prefs.size}px
              <input
                type="range"
                min={14}
                max={28}
                value={prefs.size}
                onChange={(e) => change({ size: +e.target.value })}
              />
            </label>
            <label>
              Line spacing
              <input
                type="range"
                min={1.4}
                max={2.5}
                step={0.05}
                value={prefs.spacing}
                onChange={(e) => change({ spacing: +e.target.value })}
              />
            </label>
            <label>
              Letter spacing
              <input
                type="range"
                min={0}
                max={3}
                step={0.25}
                value={prefs.letters}
                onChange={(e) => change({ letters: +e.target.value })}
              />
            </label>
            <label>
              Theme
              <select
                value={prefs.theme}
                onChange={(e) => change({ theme: e.target.value })}
              >
                {["light", "dark", "contrast"].map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
            <label>
              Reading font
              <select
                value={prefs.font}
                onChange={(e) => change({ font: e.target.value })}
              >
                {["system", "serif", "mono"].map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
            <label>
              <input
                type="checkbox"
                checked={prefs.large}
                onChange={(e) => change({ large: e.target.checked })}
              />
              Larger controls
            </label>
            <label>
              <input
                type="checkbox"
                checked={!prefs.motion}
                onChange={(e) => change({ motion: !e.target.checked })}
              />
              Reduce motion
            </label>
            <p
              style={{
                fontSize: prefs.size,
                lineHeight: prefs.spacing,
                letterSpacing: prefs.letters,
              }}
            >
              Preview: Make reading comfortable at your own pace.
            </p>
          </>
        )}
        {step === 2 && (
          <>
            <label>
              Preferred language
              <select
                value={prefs.language}
                onChange={(e) => change({ language: e.target.value })}
              >
                {[
                  ["en-IN", "English"],
                  ["hi-IN", "Hindi"],
                  ["mr-IN", "Marathi"],
                  ["gu-IN", "Gujarati"],
                  ["ta-IN", "Tamil"],
                  ["te-IN", "Telugu"],
                  ["bn-IN", "Bengali"],
                ].map(([v, n]) => (
                  <option key={v} value={v}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Speech speed
              <input
                type="range"
                min={0.5}
                max={2}
                step={0.1}
                value={prefs.rate}
                onChange={(e) => change({ rate: +e.target.value })}
              />
            </label>
            <PreferredVoice
              value={prefs.voice}
              onChange={(v) => change({ voice: v })}
            />
            <label>
              Caption size
              <input
                type="range"
                min={20}
                max={60}
                value={prefs.captionSize}
                onChange={(e) => change({ captionSize: +e.target.value })}
              />
            </label>
            <label>
              Caption background
              <select
                value={prefs.captionBackground}
                onChange={(e) => change({ captionBackground: e.target.value })}
              >
                <option value="black">Black</option>
                <option value="navy">Navy</option>
              </select>
            </label>
            <p>No microphone permission is requested during setup.</p>
          </>
        )}
        {step === 3 && (
          <>
            <label>
              <input
                type="checkbox"
                checked={history}
                onChange={(e) => setHistory(e.target.checked)}
              />
              Keep tool names and times in my account history
            </label>
            <p>
              Document content is saved only through explicit save actions.
              Optional offline documents are stored on this device. Personal
              keys clear when this tab reloads.
            </p>
          </>
        )}
        {step === 4 && (
          <>
            <PersonalKeys />
            <p>
              You can skip keys and use local tools or fixed demo samples. Enter
              at least one key for personal AI processing; setup does not spend
              credits to validate it.
            </p>
          </>
        )}
        {step === 5 && (
          <>
            <h2>Ready, {name || "reader"}</h2>
            <dl>
              <dt>Main use</dt>
              <dd>{purpose}</dd>
              <dt>Display</dt>
              <dd>
                {prefs.size}px, {prefs.theme}, {prefs.font}
              </dd>
              <dt>Speech / captions</dt>
              <dd>
                {prefs.language}, {prefs.rate}×, {prefs.captionSize}px captions
              </dd>
              <dt>AI connections entered</dt>
              <dd>
                {providers
                  .filter((p) => p.key)
                  .map((p) => p.name)
                  .join(", ") || "None — local tools available"}
              </dd>
            </dl>
            <p>
              {auth?.currentUser
                ? "Finish saves your profile and preferences privately to your account. API keys are excluded."
                : "Guest settings are stored on this device."}
            </p>
          </>
        )}
        <div className="actions">
          <button
            disabled={step === 0 || busy}
            onClick={() => setStep(step - 1)}
          >
            Back
          </button>
          {step < 5 ? (
            <button className="primary" onClick={() => setStep(step + 1)}>
              Continue
            </button>
          ) : (
            <button className="primary" disabled={busy} onClick={finish}>
              {busy ? "Saving…" : "Finish setup"}
            </button>
          )}
        </div>
        <p role="status">{message}</p>
      </section>
    </>
  );
}
