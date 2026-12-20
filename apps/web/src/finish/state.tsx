import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../auth";
import { readLocal, localKey } from "../advanced/local";
import { captureVersion, type Versions, type Snapshot } from "./core";
import type { Receipt } from "./tracking";
export type WorkspaceOptions = {
  simple: boolean;
  chosen: string[];
  favourites: string[];
};
export type WorkResult = {
  source: string;
  output: string;
  operation: string;
  at: number;
};
export type Lesson = {
  source: string;
  simplified: string;
  translated: string;
  language: string;
  questions?: {
    question: string;
    options: string[];
    correct: number;
    explanation: string;
  }[];
};
export type CoverageUnit = {
  number: number;
  status:
    "pending" | "success" | "failed" | "skipped" | "cancelled" | "partial";
  characters: number;
  included: number;
  reason?: string;
};
export type Coverage = {
  id: string;
  at: number;
  kind: string;
  units: CoverageUnit[];
  truncated: boolean;
  characters: number;
};
function options(): WorkspaceOptions {
  const raw = readLocal<Partial<WorkspaceOptions>>("workspace-options", {});
  const list = (v: unknown) =>
    Array.isArray(v)
      ? v
          .filter(
            (x) => typeof x === "string" && x.startsWith("/") && x.length < 100,
          )
          .slice(0, 100)
      : [];
  return {
    simple: raw.simple === true,
    chosen: list(raw.chosen).length
      ? list(raw.chosen)
      : [
          "/reader",
          "/vision",
          "/captions",
          "/simplify",
          "/translate",
          "/learn",
        ],
    favourites: list(raw.favourites),
  };
}
const Context = createContext<null | {
  ui: WorkspaceOptions;
  saveUI: (p: WorkspaceOptions) => void;
  versions: Versions;
  capture: (v: Snapshot) => void;
  chooseVersion: (i: number) => Snapshot | undefined;
  receipts: Receipt[];
  results: WorkResult[];
  recent: string[];
  visit: (path: string) => void;
  coverage: Coverage[];
  proof: { file?: File; recognized: string; corrected: string };
  setProof: React.Dispatch<
    React.SetStateAction<{ file?: File; recognized: string; corrected: string }>
  >;
  lesson: Lesson;
  setLesson: React.Dispatch<React.SetStateAction<Lesson>>;
  clear: () => void;
}>(null);
export function WorkbenchProvider({ children }: { children: ReactNode }) {
  const [ui, setUI] = useState(options);
  const [versions, setVersions] = useState<Versions>({
    items: [
      {
        source: "",
        output: "",
        original: "",
        at: Date.now(),
        label: "Empty workspace",
      },
    ],
    cursor: 0,
  });
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [results, setResults] = useState<WorkResult[]>([]);
  const [recent, setRecent] = useState<string[]>([]);
  const [coverage, setCoverage] = useState<Coverage[]>([]);
  const [proof, setProof] = useState<{
    file?: File;
    recognized: string;
    corrected: string;
  }>({ recognized: "", corrected: "" });
  const [lesson, setLesson] = useState<Lesson>({
    source: "",
    simplified: "",
    translated: "",
    language: "Hindi",
  });
  const clear = useCallback(() => {
    setVersions({
      items: [
        {
          source: "",
          output: "",
          original: "",
          at: Date.now(),
          label: "Empty workspace",
        },
      ],
      cursor: 0,
    });
    setReceipts([]);
    setResults([]);
    setRecent([]);
    setCoverage([]);
    setProof({ recognized: "", corrected: "" });
    setLesson({
      source: "",
      simplified: "",
      translated: "",
      language: "Hindi",
    });
  }, []);
  useEffect(() => {
    if (auth)
      return onAuthStateChanged(auth, () => {
        clear();
        setUI(options());
      });
  }, [clear]);
  useEffect(() => {
    const receipt = (e: Event) => {
      const r = (e as CustomEvent<Receipt>).detail;
      if (!r || typeof r.id !== "string") return;
      setReceipts((old) =>
        [r, ...old.filter((v) => v.id !== r.id)].slice(0, 100),
      );
    };
    const result = (e: Event) => {
      const r = (e as CustomEvent<WorkResult>).detail;
      if (!r || typeof r.source !== "string" || typeof r.output !== "string")
        return;
      setVersions((old) =>
        captureVersion(old, {
          source: r.source,
          output: r.output,
          original: r.source,
          at: r.at,
          label: "AI " + r.operation,
        }),
      );
      setResults((old) => {
        const next = [r, ...old].slice(0, 12);
        while (
          next.length > 1 &&
          next.reduce((n, v) => n + v.source.length + v.output.length, 0) >
            800000
        )
          next.pop();
        return next;
      });
    };
    const cover = (e: Event) => {
      const r = (e as CustomEvent<Coverage>).detail;
      if (r?.units)
        setCoverage((old) =>
          [r, ...old.filter((v) => v.id !== r.id)].slice(0, 20),
        );
    };
    window.addEventListener("aurora-receipt", receipt);
    window.addEventListener("aurora-result", result);
    window.addEventListener("aurora-coverage", cover);
    return () => {
      window.removeEventListener("aurora-receipt", receipt);
      window.removeEventListener("aurora-result", result);
      window.removeEventListener("aurora-coverage", cover);
    };
  }, []);
  const saveUI = useCallback((next: WorkspaceOptions) => {
    localStorage.setItem(localKey("workspace-options"), JSON.stringify(next));
    setUI(next);
  }, []);
  const capture = useCallback(
    (v: Snapshot) => setVersions((s) => captureVersion(s, v)),
    [],
  );
  const chooseVersion = (i: number) => {
    const v = versions.items[i];
    if (v) setVersions({ ...versions, cursor: i });
    return v;
  };
  const visit = useCallback(
    (path: string) =>
      setRecent((old) => [path, ...old.filter((v) => v !== path)].slice(0, 8)),
    [],
  );
  const value = useMemo(
    () => ({
      ui,
      saveUI,
      versions,
      capture,
      chooseVersion,
      receipts,
      results,
      recent,
      visit,
      coverage,
      proof,
      setProof,
      lesson,
      setLesson,
      clear,
    }),
    [
      ui,
      saveUI,
      versions,
      capture,
      receipts,
      results,
      recent,
      visit,
      coverage,
      proof,
      lesson,
      clear,
    ],
  );
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useWorkbench() {
  const value = useContext(Context);
  if (!value) throw Error("Workspace unavailable");
  return value;
}
