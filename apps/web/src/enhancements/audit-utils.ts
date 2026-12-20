export type Finding = {
  severity: string;
  rule: string;
  element: string;
  fix: string;
  standard: string;
};
export function inspectHTML(html: string) {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const out: Finding[] = [];
  const add = (
    rule: string,
    el: Element,
    fix: string,
    standard: string,
    severity = "Serious",
  ) =>
    out.push({
      rule,
      element: el.outerHTML.slice(0, 220),
      fix,
      standard,
      severity,
    });
  if (!doc.documentElement.lang)
    add(
      "Missing page language",
      doc.documentElement,
      "Add a valid lang attribute to html.",
      "WCAG 3.1.1",
    );
  if (!doc.title.trim())
    add(
      "Missing document title",
      doc.head,
      "Add a descriptive title.",
      "WCAG 2.4.2",
    );
  doc
    .querySelectorAll("img:not([alt])")
    .forEach((el) =>
      add(
        "Missing alternative text",
        el,
        'Provide meaningful alt text, or alt="" for decorative images.',
        "WCAG 1.1.1",
      ),
    );
  const ids = new Set<string>();
  doc.querySelectorAll("[id]").forEach((el) => {
    if (ids.has(el.id))
      add(
        "Duplicate ID",
        el,
        "Give elements unique IDs; check labels and ARIA references.",
        "HTML validity / manual impact review",
        "Moderate",
      );
    ids.add(el.id);
  });
  doc.querySelectorAll("input,select,textarea").forEach((el) => {
    if (
      el.getAttribute("type") === "hidden" ||
      ["submit", "button", "reset"].includes(el.getAttribute("type") ?? "")
    )
      return;
    const hasLabel =
      el.id &&
      Array.from(doc.querySelectorAll("label")).some(
        (l) => l.htmlFor === el.id,
      );
    if (
      !hasLabel &&
      !el.closest("label") &&
      !el.hasAttribute("aria-label") &&
      !el.hasAttribute("aria-labelledby")
    )
      add(
        "Potentially missing form label",
        el,
        "Add a visible associated label.",
        "WCAG 1.3.1, 3.3.2",
      );
  });
  doc.querySelectorAll("button,a[href]").forEach((el) => {
    if (
      !el.textContent?.trim() &&
      !el.hasAttribute("aria-label") &&
      !el.hasAttribute("aria-labelledby") &&
      !el.querySelector("img[alt]")
    )
      add(
        "Empty interactive element",
        el,
        "Provide a descriptive accessible name.",
        "WCAG 4.1.2, 2.4.4",
      );
  });
  let last = 0;
  doc.querySelectorAll("h1,h2,h3,h4,h5,h6").forEach((el) => {
    const level = +el.tagName[1];
    if (level > last + 1)
      add(
        "Skipped heading level",
        el,
        "Use a logical heading hierarchy.",
        "WCAG 1.3.1",
        "Moderate",
      );
    last = level;
  });
  doc.querySelectorAll("[aria-labelledby],[aria-describedby]").forEach((el) => {
    for (const id of (
      (el.getAttribute("aria-labelledby") ?? "") +
      " " +
      (el.getAttribute("aria-describedby") ?? "")
    )
      .trim()
      .split(/\s+/)) {
      if (id && !doc.getElementById(id))
        add(
          "Missing ARIA reference",
          el,
          "Reference an existing element ID.",
          "WCAG 4.1.2",
        );
    }
  });
  doc.querySelectorAll("[tabindex]").forEach((el) => {
    if (+(el.getAttribute("tabindex") ?? 0) > 0)
      add(
        "Positive tabindex",
        el,
        "Use natural document order; review keyboard navigation manually.",
        "WCAG 2.4.3",
        "Moderate",
      );
  });
  return out;
}
