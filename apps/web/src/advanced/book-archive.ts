import { unzipSync, strFromU8 } from "fflate";
export type BookChapter = {
  title: string;
  text: string;
  audio?: Uint8Array;
  audioName?: string;
  start?: number;
  end?: number;
  page?: string;
};
export function resolveArchivePath(base: string, href: string) {
  if (/^[a-z]+:|^\/\//i.test(href))
    throw Error("External book resource omitted.");
  const parts = (
    base.slice(0, base.lastIndexOf("/") + 1) +
    decodeURIComponent(href.split("#")[0])
  ).split("/");
  const result: string[] = [];
  for (const p of parts) {
    if (p === "..") {
      if (!result.length) throw Error("Invalid book resource path.");
      result.pop();
    } else if (p && p !== ".") result.push(p);
  }
  return result.join("/");
}
function parse(raw: Uint8Array | undefined, xml = false) {
  return new DOMParser().parseFromString(
    raw ? strFromU8(raw) : "",
    xml ? "application/xml" : "text/html",
  );
}
function cleanText(doc: Document) {
  doc
    .querySelectorAll("script,style,nav,iframe,object,form")
    .forEach((n) => n.remove());
  doc
    .querySelectorAll("h1,h2,h3,h4,h5,h6,p,li,div,br")
    .forEach((n) => n.appendChild(doc.createTextNode("\n")));
  const text =
    (doc.body || doc.documentElement).textContent
      ?.replace(/[ \t]+/g, " ")
      .replace(/\n{3,}/g, "\n\n")
      .trim() || "";
  if (text.length > 100000)
    throw Error(
      "A book section exceeds 100,000 characters. Use a smaller section.",
    );
  return text;
}
export function clipSeconds(raw: string | null) {
  if (!raw) return 0;
  const value = raw.replace(/^npt=/, "").replace(/s$/, "");
  const parts = value.split(":").map(Number);
  const n = parts.reduce((a, v) => a * 60 + v, 0);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}
export function parseBook(data: Uint8Array, daisy = false): BookChapter[] {
  let total = 0,
    count = 0;
  const archive = unzipSync(data, {
    filter(f) {
      if (++count > 2000) throw Error("Archive has too many entries.");
      if (f.originalSize > 30000000 || f.name.length > 300)
        throw Error("Book resource too large.");
      total += f.originalSize;
      if (total > 60000000) throw Error("Expanded book must be at most 60 MB.");
      return /\.(xml|opf|ncx|html?|xhtml|smil|txt|mp3|wav|ogg|m4a)$/i.test(
        f.name,
      );
    },
  });
  if (archive["META-INF/encryption.xml"])
    throw Error(
      "This book declares protected resources. Use an authorised unencrypted export.",
    );
  const container = parse(archive["META-INF/container.xml"], true);
  const opfPath =
    container.querySelector("rootfile")?.getAttribute("full-path") ||
    Object.keys(archive).find((p) => p.endsWith(".opf"));
  const opf = opfPath ? parse(archive[opfPath], true) : null;
  const manifest = new Map(
    Array.from(opf?.querySelectorAll("manifest > item") || []).map((item) => [
      item.getAttribute("id")!,
      {
        href: item.getAttribute("href") || "",
        type: item.getAttribute("media-type") || "",
      },
    ]),
  );
  let paths = Array.from(opf?.querySelectorAll("spine > itemref") || [])
    .map((i) => manifest.get(i.getAttribute("idref") || ""))
    .filter(Boolean)
    .map((i) => resolveArchivePath(opfPath!, i!.href));
  if (daisy && !paths.some((p) => /\.smil$/i.test(p)))
    paths = Object.keys(archive)
      .filter((p) => /\.smil$/i.test(p))
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  if (!paths.length)
    paths = Object.keys(archive).filter(
      (p) => /\.(xhtml|html?|txt)$/i.test(p) && !/(^|\/)(nav|ncc)\./i.test(p),
    );
  const chapters: BookChapter[] = [];
  for (const path of paths) {
    if (!archive[path]) continue;
    if (/\.smil$/i.test(path)) {
      const smil = parse(archive[path], true);
      for (const par of Array.from(smil.querySelectorAll("par"))) {
        const t = par.querySelector("text");
        const source = t?.getAttribute("src") || "";
        const target = resolveArchivePath(path, source);
        const doc = parse(archive[target]);
        const fragment = source.split("#")[1];
        const element = fragment
          ? doc.getElementById(decodeURIComponent(fragment))
          : doc.body;
        const text = element?.textContent?.trim() || "";
        const a = par.querySelector("audio");
        const audioPath = a
          ? resolveArchivePath(path, a.getAttribute("src") || "")
          : "";
        const audio = archive[audioPath];
        if (text || audio)
          chapters.push({
            title: text.slice(0, 80) || `Audio section ${chapters.length + 1}`,
            text,
            audio,
            audioName: audioPath,
            start: clipSeconds(
              a?.getAttribute("clipBegin") ||
                a?.getAttribute("clip-begin") ||
                null,
            ),
            end: clipSeconds(
              a?.getAttribute("clipEnd") || a?.getAttribute("clip-end") || null,
            ),
            page: element?.className.includes("page") ? text : undefined,
          });
      }
    } else {
      const doc = parse(archive[path]);
      const title =
        doc.querySelector("h1,h2,title")?.textContent?.trim() ||
        path.split("/").pop()!;
      const text = cleanText(doc);
      if (text) chapters.push({ title, text });
    }
    if (chapters.length > 500)
      throw Error("Use a book with at most 500 sections.");
  }
  if (!chapters.length)
    throw Error(
      "No readable unencrypted sections were found. DAISY audio requires included local media.",
    );
  return chapters;
}
