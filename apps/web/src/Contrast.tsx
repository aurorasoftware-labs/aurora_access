import { useState } from "react";
export function contrastRatio(foreground: string, background: string) {
  function luminance(hex: string) {
    if (!/^#[0-9a-f]{6}$/i.test(hex))
      throw Error("Use a six-digit colour such as #10213f.");
    const channels = [1, 3, 5]
      .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
  }
  const a = luminance(foreground),
    b = luminance(background);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}
export default function Contrast() {
  const [foreground, setForeground] = useState("#10213f");
  const [background, setBackground] = useState("#ffffff");
  const [status, setStatus] = useState("");
  const ratio = contrastRatio(foreground, background);
  return (
    <section className="panel">
      <h2>Colour contrast checker</h2>
      <p>
        Check actual foreground and background colours from your page. This
        calculation does not depend on the sanitized audit preview.
      </p>
      <div className="actions">
        <label>
          Foreground colour
          <input
            type="color"
            value={foreground}
            onChange={(e) => setForeground(e.target.value)}
          />
        </label>
        <label>
          Background colour
          <input
            type="color"
            value={background}
            onChange={(e) => setBackground(e.target.value)}
          />
        </label>
      </div>
      <p
        style={{
          color: foreground,
          backgroundColor: background,
          padding: 20,
          border: "1px solid var(--border)",
        }}
      >
        Preview: accessible information for everyone.
      </p>
      <p role="status">
        Contrast {ratio.toFixed(2)}:1 · AA normal text:{" "}
        {ratio >= 4.5 ? "Pass" : "Fail"} · AA large text:{" "}
        {ratio >= 3 ? "Pass" : "Fail"} · AAA normal text:{" "}
        {ratio >= 7 ? "Pass" : "Fail"}.
      </p>
      <p>
        Large text means at least 18 pt (24 CSS px), or 14 pt (about 18.7 CSS
        px) bold. A 3:1 ratio also applies to relevant non-text controls and
        graphics. Gradients, transparency, images, hover states and overlapping
        elements need additional checks.
      </p>
      <button
        onClick={() => {
          const blob = new Blob(
            [
              JSON.stringify(
                {
                  foreground,
                  background,
                  ratio,
                  aaNormalText: ratio >= 4.5,
                  aaLargeText: ratio >= 3,
                  aaaNormalText: ratio >= 7,
                  scope:
                    "Opaque sRGB colour pair only; not a WCAG certification",
                },
                null,
                2,
              ),
            ],
            { type: "application/json" },
          );
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = "aurora-contrast.json";
          a.click();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
          setStatus("Contrast report downloaded.");
        }}
      >
        Download contrast report
      </button>
      <p role="status">{status}</p>
    </section>
  );
}
