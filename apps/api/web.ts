declare const HTMLRewriter: new () => {
  on: (
    selector: string,
    handler: {
      element: (e: {
        tagName: string;
        onEndTag: (fn: () => void) => void;
      }) => void;
      text: (t: { text: string }) => void;
    },
  ) => ReturnType<typeof createRewriter>;
  transform: (r: Response) => Response;
};
function createRewriter() {
  return new HTMLRewriter();
}
// Only trusted, operator-owned destination choices. No arbitrary host fetching or redirects.
const hosts = new Set([
  "en.wikipedia.org",
  "developer.mozilla.org",
  "www.w3.org",
]);
export async function extractWeb(raw: string) {
  const url = new URL(raw);
  if (
    url.protocol !== "https:" ||
    !hosts.has(url.hostname) ||
    url.port ||
    url.username ||
    url.password
  )
    throw Error(
      "Supported public sources: en.wikipedia.org, developer.mozilla.org and www.w3.org over HTTPS. Paste text from other sources into Reader.",
    );
  const r = await fetch(url, {
    redirect: "manual",
    headers: {
      Accept: "text/html",
      "User-Agent": "AuroraAccess/0.1 public-page-reader",
    },
    signal: AbortSignal.timeout(15000),
  });
  if (
    !r.ok ||
    r.status >= 300 ||
    !r.headers.get("Content-Type")?.includes("text/html")
  )
    throw Error(
      "This page could not be read. Redirects and restricted content are not followed. Paste text into Reader instead.",
    );
  const reader = r.body?.getReader();
  if (!reader) throw Error("Empty page");
  let size = 0;
  const chunks: Uint8Array[] = [];
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > 2 * 1024 * 1024) {
      await reader.cancel();
      throw Error("Page exceeds the 2 MB extraction limit.");
    }
    chunks.push(value);
  }
  const output: string[] = [];
  const rewrite = new HTMLRewriter().on(
    "article h1, article h2, article h3, article p, article li, main h1, main h2, main h3, main p, main li",
    {
      element(e) {
        output.push(
          "\n\n" +
            (/^h[1-3]$/.test(e.tagName) ? "#".repeat(+e.tagName[1]) + " " : ""),
        );
        e.onEndTag(() => output.push("\n"));
      },
      text(t) {
        output.push(t.text);
      },
    },
  );
  await rewrite.transform(new Response(new Blob(chunks as BlobPart[]))).text();
  const text = output
    .join("")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, 100000);
  if (!text)
    throw Error("No article text found. Paste readable content into Reader.");
  return { text, source: url.href };
}
