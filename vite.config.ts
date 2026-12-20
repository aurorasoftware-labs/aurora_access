import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
let shellAssets: string[] = [];
export default defineConfig({
  plugins: [
    react(),
    tailwind(),
    {
      name: "aurora-offline-shell",
      apply: "build",
      generateBundle(_, bundle) {
        const visited = new Set<string>();
        function collect(name: string) {
          if (visited.has(name)) return;
          visited.add(name);
          const chunk = bundle[name];
          if (chunk?.type === "chunk") {
            chunk.imports.forEach(collect);
            for (const css of (
              chunk as typeof chunk & {
                viteMetadata?: { importedCss?: Set<string> };
              }
            ).viteMetadata?.importedCss || [])
              visited.add(css);
          }
        }
        for (const entry of Object.values(bundle))
          if (entry.type === "chunk" && entry.isEntry) collect(entry.fileName);
        shellAssets = [
          "/",
          "/icon.svg",
          "/manifest.webmanifest",
          "/icons/icon-192.png",
          "/icons/icon-512.png",
          ...Array.from(visited, (name) => "/" + name),
        ];
      },
      closeBundle() {
        const version = createHash("sha256")
          .update(JSON.stringify(shellAssets))
          .digest("hex")
          .slice(0, 12);
        const source = readFileSync("public/sw.js", "utf8")
          .replace('"AURORA_BUILD_VERSION"', JSON.stringify(version))
          .replace("/* AURORA_PRECACHE */ []", JSON.stringify(shellAssets));
        writeFileSync("dist/sw.js", source);
      },
    },
  ],
  server: { proxy: { "/api": "http://127.0.0.1:8787" } },
});
