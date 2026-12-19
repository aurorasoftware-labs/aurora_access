import { useEffect, useState } from "react";
export default function PreferredVoice({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  useEffect(() => {
    if (!("speechSynthesis" in window)) return;
    const refresh = () => setVoices(window.speechSynthesis.getVoices());
    refresh();
    window.speechSynthesis.addEventListener("voiceschanged", refresh);
    return () =>
      window.speechSynthesis.removeEventListener("voiceschanged", refresh);
  }, []);
  return (
    <label>
      Preferred speech voice
      <select value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="">Device default</option>
        {voices.map((voice) => (
          <option key={voice.voiceURI} value={voice.voiceURI}>
            {voice.name} · {voice.lang}
          </option>
        ))}
      </select>
      <span className="muted">
        Only voices installed or supplied by your device are listed.
      </span>
    </label>
  );
}
