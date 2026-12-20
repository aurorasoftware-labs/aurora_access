import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { destinations } from "./ConfigTools";
import { useFeatures } from "./state";
const allowed = new Set(destinations.map(([url]) => url));
export default function AccessRuntime() {
  const { config, saveConfig } = useFeatures();
  const navigate = useNavigate();
  const selected = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (
        (event.target as HTMLElement)?.closest(
          "input,textarea,select,[contenteditable=true]",
        )
      )
        return;
      if (!event.altKey || !event.shiftKey || event.ctrlKey || event.metaKey)
        return;
      const target = config.shortcuts[`Alt+Shift+${event.key.toUpperCase()}`];
      if (target && allowed.has(target)) {
        event.preventDefault();
        navigate(target);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [config.shortcuts, navigate]);
  useEffect(() => {
    if (!config.switchEnabled) return;
    let index = 0;
    const clear = () => {
      selected.current?.classList.remove("switch-selected");
      selected.current = null;
    };
    const scan = () => {
      const targets = Array.from(
        document.querySelectorAll<HTMLElement>(
          "main button:not(:disabled),main a[href],main summary",
        ),
      ).filter(
        (node) =>
          node.getClientRects().length &&
          !node.closest("[hidden],[aria-hidden=true]"),
      );
      clear();
      if (!targets.length) return;
      selected.current = targets[index++ % targets.length];
      selected.current.classList.add("switch-selected");
    };
    scan();
    const timer = setInterval(scan, config.switchInterval);
    const handler = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        saveConfig({ ...config, switchEnabled: false });
      } else if (event.key === config.switchKey) {
        event.preventDefault();
        selected.current?.click();
      }
    };
    window.addEventListener("keydown", handler);
    return () => {
      clearInterval(timer);
      clear();
      window.removeEventListener("keydown", handler);
    };
  }, [config, saveConfig]);
  return config.switchEnabled ? (
    <aside className="switch-toolbar" aria-label="Switch navigation">
      <span>
        Switch scanning active · {config.switchKey} selects · Escape stops
      </span>
      <button onClick={() => saveConfig({ ...config, switchEnabled: false })}>
        Stop scanning
      </button>
    </aside>
  ) : null;
}
