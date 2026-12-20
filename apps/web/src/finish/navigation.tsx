import { NavLink, type NavLinkProps, Link } from "react-router-dom";
import { useWorkbench } from "./state";
const always = new Set([
  "/",
  "/home",
  "/overview",
  "/start",
  "/tools",
  "/settings",
  "/settings/workspace",
  "/help",
  "/account",
  "/login",
  "/demo",
]);
export function visibleTool(path: string, chosen: string[], simple: boolean) {
  return !simple || always.has(path) || chosen.includes(path);
}
export function SmartNavLink(props: NavLinkProps) {
  const { ui } = useWorkbench();
  if (
    typeof props.to === "string" &&
    !visibleTool(props.to, ui.chosen, ui.simple)
  )
    return null;
  return <NavLink {...props} />;
}
export function WorkspaceBar({
  restore,
}: {
  restore: (v: { source: string; output: string; original: string }) => void;
}) {
  const { versions, chooseVersion, ui, saveUI, coverage } = useWorkbench();
  function move(i: number) {
    const v = chooseVersion(i);
    if (v) restore(v);
  }
  return (
    <section className="workspace-bar no-print" aria-label="Workspace controls">
      <Link to="/home">Your home</Link>
      <Link to="/start">Help me…</Link>
      <button
        disabled={versions.cursor <= 0}
        onClick={() => move(versions.cursor - 1)}
      >
        Undo workspace change
      </button>
      <button
        disabled={versions.cursor >= versions.items.length - 1}
        onClick={() => move(versions.cursor + 1)}
      >
        Redo workspace change
      </button>
      <Link to="/workspace/history">Version history</Link>
      {coverage[0] && (
        <Link to="/documents/coverage">
          Latest extraction:{" "}
          {coverage[0].units.filter((u) => u.status === "success").length}{" "}
          completed,{" "}
          {
            coverage[0].units.filter(
              (u) => u.status === "failed" || u.status === "partial",
            ).length
          }{" "}
          need review
        </Link>
      )}
      {ui.simple && (
        <button onClick={() => saveUI({ ...ui, simple: false })}>
          Show all tools
        </button>
      )}
    </section>
  );
}
