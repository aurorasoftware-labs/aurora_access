import { useState } from "react";
import { Source, Export, Import, type AdvancedProps } from "./common";
import { useLocal, useMessage } from "./local";
import { normalizeText } from "./core";
import { listItems } from "../storage";
type Item = {
  id: string;
  title: string;
  text: string;
  folder: string;
  tags: string;
  at: number;
};
export default function Collections({
  path,
  text,
  setText,
  transfer,
}: AdvancedProps) {
  const [items, saveItems] = useLocal<Item[]>("documents", []);
  const [title, setTitle] = useState("");
  const [folder, setFolder] = useState("General");
  const [tags, setTags] = useState("");
  const [query, setQuery] = useState("");
  const [cloudItems, setCloudItems] = useState<
    { id: string; text?: string; title?: string }[]
  >([]);
  const m = useMessage();
  const duplicate = items.find(
    (i) => normalizeText(i.text) === normalizeText(text),
  );
  const offline = path === "/reader/offline",
    duplicates = path === "/library/duplicates";
  const visible = items.filter((i) =>
    `${i.title} ${i.folder} ${i.tags}`
      .toLowerCase()
      .includes(query.toLowerCase()),
  );
  function save() {
    if (!text.trim()) throw Error("Choose some text first.");
    if (duplicate) throw Error(`Already saved as ${duplicate.title}.`);
    if (items.length >= 25)
      throw Error("Keep at most 25 documents; export older content first.");
    saveItems([
      ...items,
      {
        id: crypto.randomUUID(),
        title: title || text.slice(0, 60),
        text,
        folder: folder || "General",
        tags,
        at: Date.now(),
      },
    ]);
    m.setMessage("Saved explicitly on this device.");
  }
  return (
    <section className="panel">
      <p>
        {offline
          ? "Save selected text for offline reading on this device. Open this tool once online to cache its code. No AI processing is available offline."
          : duplicates
            ? "Detects identical text after whitespace, case and Unicode normalisation. Similar wording may still differ."
            : "Organise explicitly saved device documents into folders and comma-separated tags."}{" "}
        Optional documents are shared by these three tools and excluded from
        automatic cloud sync.
      </p>
      <Source text={text} setText={setText} />
      <label>
        Document title
        <input
          value={title}
          maxLength={120}
          onChange={(e) => setTitle(e.target.value)}
        />
      </label>
      <label>
        Folder
        <input
          value={folder}
          maxLength={80}
          onChange={(e) => setFolder(e.target.value)}
        />
      </label>
      <label>
        Tags
        <input
          value={tags}
          maxLength={200}
          onChange={(e) => setTags(e.target.value)}
        />
      </label>
      {duplicate && <p role="status">Duplicate found: {duplicate.title}</p>}
      <button
        disabled={!text.trim() || !!duplicate}
        onClick={() => m.run(save)}
      >
        Save selected text {offline ? "for offline reading" : "to collection"}
      </button>
      {duplicates && (
        <>
          <button
            onClick={() =>
              m.run(async () => {
                setCloudItems(await listItems("saved"));
                m.setMessage("Loaded up to 100 cloud entries for comparison.");
              })
            }
          >
            Check my cloud library
          </button>
          {cloudItems
            .filter(
              (i) => i.text && normalizeText(i.text) === normalizeText(text),
            )
            .map((i) => (
              <p key={i.id}>Cloud duplicate: {i.title}</p>
            ))}
        </>
      )}
      <label>
        Search folders, tags and titles
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      {visible.map((i) => (
        <article className="finding" key={i.id}>
          <h2>{i.title}</h2>
          <p>
            {i.folder} · {i.tags}
          </p>
          <details>
            <summary>Read saved text</summary>
            <p className="output">{i.text}</p>
          </details>
          <button onClick={() => transfer(i.text, "reader")}>
            Open in Reader
          </button>
          <label>
            Move to folder
            <input
              value={i.folder}
              maxLength={80}
              onChange={(e) =>
                saveItems(
                  items.map((v) =>
                    v.id === i.id ? { ...v, folder: e.target.value } : v,
                  ),
                )
              }
            />
          </label>
          <label>
            Edit tags
            <input
              value={i.tags}
              maxLength={200}
              onChange={(e) =>
                saveItems(
                  items.map((v) =>
                    v.id === i.id ? { ...v, tags: e.target.value } : v,
                  ),
                )
              }
            />
          </label>
          <button onClick={() => saveItems(items.filter((v) => v.id !== i.id))}>
            Remove local document
          </button>
        </article>
      ))}
      <Export value={items} />
      <Import
        onData={(raw) => {
          if (
            !Array.isArray(raw) ||
            raw.length > 25 ||
            raw.some(
              (i) =>
                !i ||
                typeof i.title !== "string" ||
                i.title.length > 120 ||
                typeof i.text !== "string" ||
                i.text.length > 40000 ||
                typeof i.folder !== "string" ||
                i.folder.length > 80 ||
                typeof i.tags !== "string" ||
                i.tags.length > 200,
            )
          )
            throw Error("Invalid document collection.");
          const unique = new Map<string, Item>();
          for (const i of raw)
            unique.set(normalizeText(i.text), {
              ...i,
              id: crypto.randomUUID(),
              at: Date.now(),
            });
          saveItems([...unique.values()]);
        }}
      />
      <p role="status">{m.message}</p>
    </section>
  );
}
