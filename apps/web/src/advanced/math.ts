export function describeMath(raw: string) {
  if (raw.length > 8000)
    throw Error("Use an expression up to 8,000 characters.");
  const steps: string[] = [];
  if (raw.trim().startsWith("<")) {
    const doc = new DOMParser().parseFromString(raw, "application/xml");
    if (doc.querySelector("parsererror")) throw Error("Invalid MathML.");
    let nodes = 0;
    function read(node: Element, depth = 0): string {
      if (++nodes > 500 || depth > 30) throw Error("Expression too complex.");
      const values = Array.from(node.children).map((c) => read(c, depth + 1));
      const name = node.localName;
      if (["math", "mrow", "semantics"].includes(name)) return values.join(" ");
      if (["mi", "mn", "mo", "mtext"].includes(name))
        return (node.textContent || "")
          .replace(/=/g, " equals ")
          .replace(/×/g, " times ")
          .replace(/−/g, " minus ");
      if (name === "mfrac") {
        const s = `fraction with numerator ${values[0]} and denominator ${values[1]}`;
        steps.push(s);
        return s;
      }
      if (name === "msup") return `${values[0]} to the power ${values[1]}`;
      if (name === "msub") return `${values[0]} subscript ${values[1]}`;
      if (name === "msqrt") return `square root of ${values.join(" ")}`;
      if (name === "mroot") return `${values[1]} root of ${values[0]}`;
      if (["annotation", "annotation-xml"].includes(name)) return "";
      throw Error(`Unsupported MathML element: ${name}.`);
    }
    const speech = read(doc.documentElement);
    return { speech, steps: [...steps, `Read the full expression: ${speech}`] };
  }
  if (!/^[\p{L}\p{N}\s.+\-*/^=(),√×÷≤≥<>]+$/u.test(raw))
    throw Error("Use simple linear notation or supported MathML.");
  const speech = raw
    .replace(/√/g, " square root of ")
    .replace(/\^/g, " to the power ")
    .replace(/\*/g, " times ")
    .replace(/\//g, " divided by ")
    .replace(/\+/g, " plus ")
    .replace(/-/g, " minus ")
    .replace(/=/g, " equals ")
    .replace(/\(/g, " open parenthesis ")
    .replace(/\)/g, " close parenthesis ");
  return {
    speech,
    steps: [
      "Read grouped terms inside parentheses first.",
      "Read powers and roots with their base or radicand.",
      `Read the expression: ${speech}`,
    ],
  };
}
