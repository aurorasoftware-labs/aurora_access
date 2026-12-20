import {
  createContext,
  useContext,
  useMemo,
  useState,
  useCallback,
  type ReactNode,
} from "react";
import type { Segment } from "../../../../packages/shared";
export type Timeline = {
  text: string;
  segments: (Segment & { speaker?: string })[];
  file?: File;
};
export type AccessConfig = {
  ocrLanguage: string;
  vocabulary: string[];
  corrections: { from: string; to: string }[];
  shortcuts: Record<string, string>;
  voiceCommands: Record<string, string>;
  switchEnabled: boolean;
  switchKey: "F8" | "F9";
  switchInterval: number;
};
function parseConfig(raw: unknown): AccessConfig {
  const value = (
    raw && typeof raw === "object" ? raw : {}
  ) as Partial<AccessConfig>;
  const map = (input: unknown) =>
    Object.fromEntries(
      Object.entries(input && typeof input === "object" ? input : {})
        .slice(0, 30)
        .filter(
          ([key, val]) =>
            key.length <= 80 && typeof val === "string" && val.length <= 80,
        ),
    );
  return {
    ocrLanguage: ["eng", "hin", "mar", "guj", "tam", "tel", "ben"].includes(
      value.ocrLanguage || "",
    )
      ? value.ocrLanguage!
      : "eng",
    vocabulary: Array.isArray(value.vocabulary)
      ? value.vocabulary
          .filter((v) => typeof v === "string" && v.length <= 80)
          .slice(0, 50)
      : [],
    corrections: Array.isArray(value.corrections)
      ? value.corrections
          .filter(
            (v) =>
              v &&
              typeof v.from === "string" &&
              v.from.trim() &&
              v.from.length <= 80 &&
              typeof v.to === "string" &&
              v.to.length <= 200,
          )
          .slice(0, 100)
      : [],
    shortcuts: map(value.shortcuts),
    voiceCommands: map(value.voiceCommands),
    switchEnabled: value.switchEnabled === true,
    switchKey: value.switchKey === "F9" ? "F9" : "F8",
    switchInterval: Math.min(
      5000,
      Math.max(800, Number(value.switchInterval) || 1800),
    ),
  };
}
export function readAccessConfig(): AccessConfig {
  try {
    return parseConfig(
      JSON.parse(localStorage.getItem("aurora.access-config") || "{}"),
    );
  } catch {
    return parseConfig({});
  }
}
export type Study = {
  cards?: { question: string; answer: string }[];
  questions?: {
    question: string;
    options: string[];
    correct: number;
    explanation: string;
  }[];
  answer?: { answer: string; citations: { quote: string }[] };
  parallel?: { original: string; translated: string }[];
};
type State = {
  timeline: Timeline;
  setTimeline: (v: Timeline) => void;
  config: AccessConfig;
  saveConfig: (v: AccessConfig) => void;
  notice: string;
  setNotice: (v: string) => void;
  study: Study;
  setStudy: React.Dispatch<React.SetStateAction<Study>>;
};
const Context = createContext<State | null>(null);
export function FeatureProvider({ children }: { children: ReactNode }) {
  const [timeline, setTimeline] = useState<Timeline>({
    text: "",
    segments: [],
  });
  const [config, setConfig] = useState(readAccessConfig);
  const [notice, setNotice] = useState("");
  const [study, setStudy] = useState<Study>({});
  const saveConfig = useCallback((next: AccessConfig) => {
    const parsed = parseConfig(next);
    localStorage.setItem("aurora.access-config", JSON.stringify(parsed));
    setConfig(parsed);
  }, []);
  const value = useMemo(
    () => ({
      timeline,
      setTimeline,
      config,
      notice,
      setNotice,
      study,
      setStudy,
      saveConfig,
    }),
    [timeline, config, notice, study, saveConfig],
  );
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useFeatures() {
  const value = useContext(Context);
  if (!value) throw Error("Feature workspace unavailable");
  return value;
}
