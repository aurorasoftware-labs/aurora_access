declare const HTMLRewriter: new () => {
  on: (
    selector: string,
    handler: {
      element: (e: {
        tagName: string;
        getAttribute: (name: string) => string | null;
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
  "hi.wikipedia.org",
  "mr.wikipedia.org",
  "gu.wikipedia.org",
  "ta.wikipedia.org",
  "te.wikipedia.org",
  "bn.wikipedia.org",
  "learn.microsoft.com",
  "firebase.google.com",
  "developers.cloudflare.com",
  "ai.google.dev",
]);
export async function publicHTML(raw: string) {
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
  return {
    html: await new Blob(chunks as BlobPart[]).text(),
    source: url.href,
  };
}
export async function extractWeb(raw: string) {
  const { html, source } = await publicHTML(raw);
  const output: string[] = [];
  const rewrite = new HTMLRewriter().on(
    "article h1, article h2, article h3,article h4,article h5,article h6, article p, article li, main h1, main h2, main h3,main h4,main h5,main h6, main p, main li",
    {
      element(e) {
        output.push(
          "\n\n" +
            (/^h[1-6]$/.test(e.tagName) ? "#".repeat(+e.tagName[1]) + " " : ""),
        );
        e.onEndTag(() => output.push("\n"));
      },
      text(t) {
        output.push(t.text);
      },
    },
  );
  const links = new Map<string, string>();
  let activeLink = "";
  rewrite.on("article a[href], main a[href]", {
    element(e) {
      try {
        const href = new URL(e.getAttribute("href") || "", source);
        activeLink = ["http:", "https:"].includes(href.protocol)
          ? href.href
          : "";
        if (activeLink && !links.has(activeLink)) links.set(activeLink, "");
        e.onEndTag(() => {
          activeLink = "";
        });
      } catch {
        activeLink = "";
      }
    },
    text(t) {
      if (activeLink)
        links.set(activeLink, (links.get(activeLink) || "") + t.text);
    },
  });
  await rewrite.transform(new Response(html)).text();
  if (links.size)
    output.push(
      "\n\nReferenced links:\n" +
        Array.from(links)
          .slice(0, 100)
          .map(([href, label]) => "- " + (label.trim() || href) + ": " + href)
          .join("\n"),
    );

  const text = output
    .join("")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, 100000);
  if (!text)
    throw Error("No article text found. Paste readable content into Reader.");
  return { text, source };
}
