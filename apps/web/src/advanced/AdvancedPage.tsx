import { useState } from "react";
import { Link } from "react-router-dom";
import { additionalRoutes } from "./core";
import { type AdvancedProps } from "./common";
import { defaults } from "../../../../packages/shared";
import Learning from "./Learning";
import Voice from "./Voice";
import Profiles from "./Profiles";
import Assistance from "./Assistance";
import Language from "./Language";
import Privacy from "./Privacy";
import Collections from "./Collections";
import Books from "./Books";
import Documents from "./Documents";
import Structured from "./Structured";
import CaptionsExtra from "./CaptionsExtra";
import Visual from "./Visual";
import Community from "./Community";
export default function AdvancedPage(
  props: AdvancedProps & {
    prefs: typeof defaults;
    setPrefs: (p: typeof defaults) => void;
  },
) {
  const entry = additionalRoutes.find(([path]) => path === props.path);
  const [message, setMessage] = useState("");
  if (!entry) return <p>Tool not found.</p>;
  const [, title, group] = entry;
  const tool =
    group === "learning" ? (
      <Learning {...props} />
    ) : group === "voice" ? (
      <Voice {...props} />
    ) : group === "profile" ? (
      <Profiles prefs={props.prefs} setPrefs={props.setPrefs} />
    ) : group === "assistance" ? (
      <Assistance {...props} />
    ) : group === "language" ? (
      <Language {...props} />
    ) : group === "privacy" ? (
      <Privacy {...props} />
    ) : group === "library" ? (
      <Collections {...props} />
    ) : group === "book" ? (
      <Books {...props} />
    ) : group === "document" ? (
      <Documents {...props} />
    ) : group === "structured" ? (
      <Structured {...props} />
    ) : group === "caption" ? (
      <CaptionsExtra {...props} />
    ) : group === "visual" ? (
      <Visual {...props} />
    ) : (
      <Community />
    );
  return (
    <>
      <div className="page-title">
        <div>
          <div className="eyebrow">AURORA {group.toUpperCase()}</div>
          <h1>{title}</h1>
          <p>
            <Link to="/tools">All tools</Link> · {props.path}
          </p>
        </div>
        <button
          onClick={() =>
            navigator.clipboard
              .writeText(location.origin + props.path)
              .then(() =>
                setMessage("Tool URL copied without document content."),
              )
              .catch(() => setMessage("Copy the browser address."))
          }
        >
          Copy page link
        </button>
      </div>
      {message && <p role="status">{message}</p>}
      {tool}
    </>
  );
}
