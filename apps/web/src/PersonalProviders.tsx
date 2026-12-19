import {
  providerDefaults,
  audioDefault,
} from "../../../packages/shared/provider-defaults";
import { createContext, useContext, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
export type PersonalProvider = {
  name: "groq" | "openrouter" | "gemini";
  key: string;
  textModel?: string;
  visionModel?: string;
  audioModel?: string;
};
const Context = createContext<{
  providers: PersonalProvider[];
  setProviders: (p: PersonalProvider[]) => void;
}>({ providers: [], setProviders: () => {} });
export function PersonalProviderContext({ children }: { children: ReactNode }) {
  const [providers, setProviders] = useState<PersonalProvider[]>([]);
  return (
    <Context.Provider value={{ providers, setProviders }}>
      {children}
    </Context.Provider>
  );
}
export function usePersonalProviders() {
  return useContext(Context);
}
export function PersonalKeys() {
  const { providers, setProviders } = usePersonalProviders();
  function change(
    name: PersonalProvider["name"],
    field: keyof PersonalProvider,
    value: string,
  ) {
    const next = providers.find((p) => p.name === name) || {
      name,
      key: "",
      ...providerDefaults[name],
      ...(name === "groq" ? { audioModel: audioDefault } : {}),
    };
    setProviders([
      ...providers.filter((p) => p.name !== name),
      { ...next, [field]: value },
    ]);
  }
  return (
    <section className="panel">
      <h2>Your AI connections</h2>
      <p>
        Models are preconfigured; enter your API keys to use personal content.
        Keys stay in this tab’s memory and clear on reload. Requests send them
        over HTTPS to Aurora’s API and the selected provider. They are not saved
        to your account or browser storage.
      </p>
      {(["groq", "openrouter", "gemini"] as const).map((name) => {
        const p = providers.find((v) => v.name === name) || {
          name,
          key: "",
          ...providerDefaults[name],
          ...(name === "groq" ? { audioModel: audioDefault } : {}),
        };
        return (
          <details key={name}>
            <summary>
              {name === "groq"
                ? "Groq"
                : name === "openrouter"
                  ? "OpenRouter"
                  : "Gemini"}{" "}
              {p?.key ? "· key entered" : ""}
            </summary>
            <label>
              {name} API key
              <input
                type="password"
                autoComplete="off"
                spellCheck={false}
                value={p?.key || ""}
                onChange={(e) => change(name, "key", e.target.value)}
                maxLength={512}
              />
            </label>
            <label>
              {name} text model ID
              <input
                value={p?.textModel || ""}
                onChange={(e) => change(name, "textModel", e.target.value)}
                maxLength={150}
              />
            </label>
            <label>
              {name} image model ID (optional)
              <input
                value={p?.visionModel || ""}
                onChange={(e) => change(name, "visionModel", e.target.value)}
                maxLength={150}
              />
            </label>
            {name === "groq" && (
              <label>
                Groq transcription model ID
                <input
                  value={p?.audioModel || ""}
                  onChange={(e) => change(name, "audioModel", e.target.value)}
                  maxLength={150}
                />
              </label>
            )}
          </details>
        );
      })}
      <button onClick={() => setProviders([])}>
        Clear my keys from this tab
      </button>
      <p className="muted">
        Your provider’s usage charges and retention terms apply. Model IDs are
        checked when processing; no availability is claimed until a real request
        succeeds. Server-held demo keys are available only for the fixed demo
        samples.
      </p>
      <Link to="/demo">Try the owner-funded demo instead</Link>
    </section>
  );
}
export function PersonalKeyHint() {
  const { providers } = usePersonalProviders();
  return (
    <p className="muted">
      {providers.some((p) => p.key) ? (
        "Using your personal AI connections for this request."
      ) : (
        <>
          Personal AI content requires your own connection.{" "}
          <Link to="/account">Add your API keys</Link> or{" "}
          <Link to="/demo">try fixed demo samples</Link>.
        </>
      )}
    </p>
  );
}
