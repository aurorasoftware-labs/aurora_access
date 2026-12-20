import { unzipSync, strFromU8 } from "fflate";
export function checkMarkup(raw: string, markdown = false) {
  const findings: string[] = [];
  if (markdown) {
    const headings = [...raw.matchAll(/^(#{1,6})\s+/gm)].map(
      (m) => m[1].length,
    );
    if (!headings.length) findings.push("No Markdown headings found.");
    for (let i = 1; i < headings.length; i++)
      if (headings[i] > headings[i - 1] + 1)
        findings.push("Heading levels skip a level.");
    for (const m of raw.matchAll(/\[([^\]]*)\]\(([^)]+)\)/g))
      if (!m[1].trim() || /^(click here|here|link)$/i.test(m[1]))
        findings.push("Use descriptive link text.");
    for (const m of raw.matchAll(/!\[([^\]]*)\]\(/g))
      if (!m[1].trim())
        findings.push("Image has empty alt text; confirm it is decorative.");
    return findings;
  }
  const doc = new DOMParser().parseFromString(raw, "text/html");
  if (!doc.querySelector("h1")) findings.push("No main heading (h1) found.");
  if (!doc.documentElement.lang) findings.push("Document language is missing.");
  if (!doc.querySelector("title")?.textContent?.trim())
    findings.push("Document title is missing.");
  doc.querySelectorAll("img").forEach((i) => {
    if (!i.hasAttribute("alt"))
      findings.push("Image is missing an alt attribute.");
  });
  doc.querySelectorAll("a[href]").forEach((a) => {
    if (
      !a.textContent?.trim() ||
      /^(click here|here|link)$/i.test(a.textContent.trim())
    )
      findings.push("Link needs a descriptive accessible label.");
  });
  doc.querySelectorAll("table").forEach((t) => {
    if (!t.querySelector("th")) findings.push("Table has no header cells.");
  });
  const hs = Array.from(doc.querySelectorAll("h1,h2,h3,h4,h5,h6")).map(
    (h) => +h.tagName[1],
  );
  for (let i = 1; i < hs.length; i++)
    if (hs[i] > hs[i - 1] + 1) findings.push("Heading levels skip a level.");
  return findings;
}
export async function checkDocument(file: File) {
  if (file.size > 5000000) throw Error("Use a document up to 5 MB.");
  if (/\.(html?|md)$/i.test(file.name))
    return checkMarkup(await file.text(), /\.md$/i.test(file.name));
  if (/\.docx$/i.test(file.name)) {
    let expanded = 0;
    const files = unzipSync(new Uint8Array(await file.arrayBuffer()), {
      filter(f) {
        expanded += f.originalSize;
        if (expanded > 20000000 || f.originalSize > 10000000)
          throw Error("Expanded document is too large.");
        return /word\/(document.xml|_rels\/document.xml.rels)$/.test(f.name);
      },
    });
    if (!files["word/document.xml"]) throw Error("Missing Word document XML.");
    const xml = new DOMParser().parseFromString(
      strFromU8(files["word/document.xml"]),
      "application/xml",
    );
    const findings: string[] = [];
    const nodes = Array.from(xml.getElementsByTagName("*"));
    if (
      !nodes.some(
        (n) =>
          n.localName === "pStyle" &&
          /heading/i.test(n.getAttribute("w:val") || ""),
      )
    )
      findings.push(
        "No standard heading styles found; custom styles need manual review.",
      );
    nodes
      .filter((n) => n.localName === "docPr")
      .forEach((n) => {
        if (!n.getAttribute("descr") && !n.getAttribute("title"))
          findings.push(
            "Drawing is missing a description; confirm whether decorative.",
          );
      });
    nodes
      .filter((n) => n.localName === "hyperlink")
      .forEach((n) => {
        if (
          !n.textContent?.trim() ||
          /^(click here|here|link)$/i.test(n.textContent.trim())
        )
          findings.push("Hyperlink text may be unclear.");
      });
    return findings;
  }
  if (/\.pdf$/i.test(file.name)) {
    const pdf = await import("pdfjs-dist");
    pdf.GlobalWorkerOptions.workerSrc = new URL(
      "pdfjs-dist/build/pdf.worker.min.mjs",
      import.meta.url,
    ).href;
    const task = pdf.getDocument({ data: await file.arrayBuffer() });
    try {
      const doc = await task.promise;
      if (doc.numPages > 100) throw Error("Use at most 100 pages.");
      const findings: string[] = [];
      const metadata = await doc.getMetadata();
      if (!(metadata.info as { Title?: string }).Title)
        findings.push("PDF title metadata is missing.");
      if (!(await doc.getOutline()))
        findings.push("No document outline/bookmarks found.");
      let tagged = 0;
      for (let i = 1; i <= Math.min(doc.numPages, 10); i++) {
        const page = await doc.getPage(i);
        if (await page.getStructTree()) tagged++;
        page.cleanup();
      }
      if (!tagged)
        findings.push(
          "No structure tree found in the first 10 pages or fewer.",
        );
      findings.push(
        "PDF checks sample up to 10 pages. Reading order, image descriptions, contrast and PDF/UA conformance need manual review.",
      );
      return findings;
    } finally {
      await task.destroy();
    }
  }
  throw Error("Choose DOCX, PDF, HTML or Markdown.");
}
