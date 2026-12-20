import { useState } from "react";
import { AIAction, type AdvancedProps } from "./common";
import { useMessage, useObjectURL } from "./local";
import { downloadData } from "../enhancements/common";
export default function Visual({ path }: AdvancedProps) {
  const [file, setFile] = useState<File>();
  const [image, setImage] = useState("");
  const [description, setDescription] = useState("");
  const [context, setContext] = useState("");
  const [reviewed, setReviewed] = useState(false);
  const url = useObjectURL(file);
  const m = useMessage();
  const chart = path === "/vision/charts";
  return (
    <section className="panel">
      <label>
        Upload {chart ? "a chart" : "an image"}
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={(e) =>
            m.run(async () => {
              const f = e.target.files?.[0];
              if (!f) return;
              if (
                f.size > 5000000 ||
                !["image/png", "image/jpeg", "image/webp"].includes(f.type)
              )
                throw Error("Use PNG, JPEG or WebP up to 5 MB.");
              setFile(f);
              setDescription("");
              setReviewed(false);
              const reader = new FileReader();
              reader.onload = () => setImage(String(reader.result));
              reader.readAsDataURL(f);
            })
          }
        />
      </label>
      {url && (
        <img
          src={url}
          alt="Uploaded source for review"
          style={{ maxWidth: "100%", maxHeight: 400 }}
        />
      )}
      <label>
        Context or purpose of image
        <input
          value={context}
          maxLength={1000}
          onChange={(e) => setContext(e.target.value)}
        />
      </label>
      <AIAction
        text={
          image
            ? (chart
                ? "Describe visible chart axes, labels, units, legend, trends and data limitations. Do not invent exact values that are unreadable."
                : "Draft concise, useful alt text describing the visible image for its stated context.") +
              " Context: " +
              context
            : ""
        }
        format="rewrite"
        extra={{
          operation: "vision",
          image,
          mode: chart
            ? "Chart analysis: axes, units, trends, uncertainty"
            : "Concise alternative text",
        }}
        label={chart ? "Explain chart" : "Draft image description"}
        onResult={setDescription}
      />
      <p>
        {chart
          ? "Check axes, units and values against the source before relying on the explanation."
          : "Review and edit the description; decorative images may intentionally need empty alt text."}
      </p>
      <label>
        Editable {chart ? "chart explanation" : "image description"}
        <textarea
          value={description}
          maxLength={10000}
          onChange={(e) => {
            setDescription(e.target.value);
            setReviewed(false);
          }}
        />
      </label>
      <label>
        <input
          type="checkbox"
          checked={reviewed}
          onChange={(e) => setReviewed(e.target.checked)}
        />
        I reviewed this description against the image
      </label>
      <button
        disabled={!reviewed}
        onClick={() =>
          downloadData(
            description,
            chart ? "chart-explanation.txt" : "alt-text.txt",
          )
        }
      >
        Export reviewed text
      </button>
      <p role="status">{m.message}</p>
    </section>
  );
}
