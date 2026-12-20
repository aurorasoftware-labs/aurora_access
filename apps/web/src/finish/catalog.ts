import { enhancementRoutes } from "../../../../packages/shared/enhancements";
import { additionalRoutes } from "../advanced/core";
import { finalRoutes } from "./core";
export const allTools = [
  ...[
    "reader",
    "vision",
    "captions",
    "simplify",
    "translate",
    "media",
    "web",
    "audit",
    "settings",
  ].map((path) => ["/" + path, path[0].toUpperCase() + path.slice(1)] as const),
  ...enhancementRoutes.map(([path, title]) => [path, title] as const),
  ...additionalRoutes.map(([path, title]) => [path, title] as const),
  ...finalRoutes,
];
export function toolTitle(path: string) {
  const names: Record<string, string> = {
    "/": "Your home",
    "/tools": "All tools",
    "/overview": "Overview",
    "/saved": "Saved content",
    "/history": "Processing history",
    "/account": "Your account",
    "/welcome": "Quick setup",
    "/status": "Service status",
    "/admin": "Management",
    "/management": "Management",
    "/demo": "Guided demo",
    "/companion": "Windows companion",
    "/screen": "Screen Assist",
    "/classroom": "Classroom",
  };
  return allTools.find((t) => t[0] === path)?.[1] || names[path] || "Workspace";
}
