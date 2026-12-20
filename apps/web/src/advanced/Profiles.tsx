import { useState } from "react";
import { preferences, defaults } from "../../../../packages/shared";
import { useLocal, useMessage } from "./local";
import { Export, Import } from "./common";
import { loadProfile, saveProfile } from "./cloud";
import { auth } from "../auth";
export default function Profiles({
  prefs,
  setPrefs,
}: {
  prefs: typeof defaults;
  setPrefs: (p: typeof defaults) => void;
}) {
  const [profiles, saveProfiles] = useLocal<
    { id: string; name: string; prefs: typeof defaults }[]
  >("profiles", []);
  const [name, setName] = useState("");
  const [purpose, setPurpose] = useState("Everyday use");
  const m = useMessage();
  return (
    <section className="panel">
      <h2>Named accessibility profiles</h2>
      <p>
        Save the current display, speech and caption preferences as a preset.
        API keys are excluded.
      </p>
      <label>
        Preset name
        <input
          value={name}
          maxLength={80}
          onChange={(e) => setName(e.target.value)}
        />
      </label>
      <button
        disabled={!name.trim() || profiles.length >= 12}
        onClick={() =>
          saveProfiles([
            ...profiles,
            { id: crypto.randomUUID(), name, prefs: preferences(prefs) },
          ])
        }
      >
        Save current settings as preset
      </button>
      {profiles.map((p) => (
        <article key={p.id}>
          <h3>{p.name}</h3>
          <button
            onClick={() => {
              setPrefs(preferences(p.prefs));
              m.setMessage(`${p.name} applied.`);
            }}
          >
            Apply {p.name}
          </button>
          <button
            onClick={() => saveProfiles(profiles.filter((v) => v.id !== p.id))}
          >
            Delete {p.name}
          </button>
        </article>
      ))}
      <Export value={profiles} />
      <Import
        onData={(raw) => {
          if (
            !Array.isArray(raw) ||
            raw.length > 12 ||
            raw.some(
              (p) =>
                typeof p.name !== "string" || p.name.length > 80 || !p.prefs,
            )
          )
            throw Error("Invalid profiles.");
          saveProfiles(
            raw.map((p) => ({
              id: crypto.randomUUID(),
              name: p.name,
              prefs: preferences(p.prefs),
            })),
          );
        }}
      />
      <h2>Account profile</h2>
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
        <input
          value={purpose}
          maxLength={120}
          onChange={(e) => setPurpose(e.target.value)}
        />
      </label>
      <button
        disabled={!auth?.currentUser}
        onClick={() =>
          m.run(async () => {
            const p = await loadProfile();
            if (p) {
              setName(p.name);
              setPurpose(p.purpose);
            }
            m.setMessage(
              p ? "Profile loaded." : "Complete setup to create your profile.",
            );
          })
        }
      >
        Load account profile
      </button>
      <button
        disabled={!auth?.currentUser}
        onClick={() =>
          m.run(async () => {
            await saveProfile({
              name,
              purpose,
              language: prefs.language,
              setupComplete: true,
            });
            m.setMessage("Profile saved privately.");
          })
        }
      >
        Save account profile
      </button>
      <p role="status">{m.message}</p>
    </section>
  );
}
