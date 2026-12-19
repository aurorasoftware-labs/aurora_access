import { Link, useNavigate } from "react-router-dom";
import { defaults } from "../../../packages/shared";
export default function Onboarding({
  setPrefs,
}: {
  setPrefs: (p: typeof defaults) => void;
}) {
  const navigate = useNavigate();
  return (
    <>
      <h1>Make this space comfortable.</h1>
      <section className="panel">
        <p>
          These optional preferences change presentation without asking you to
          disclose a disability. You can adjust every setting later.
        </p>
        <div className="actions">
          {[
            ["Larger text", { size: 22, large: true }],
            ["Focus on captions", { captionSize: 40, theme: "dark" }],
            ["Comfortable reading", { size: 20, spacing: 2 }],
            ["Less motion", { motion: false }],
          ].map(([name, preset]) => (
            <button
              key={String(name)}
              onClick={() => {
                setPrefs({
                  ...defaults,
                  ...(preset as Partial<typeof defaults>),
                });
                navigate("/");
              }}
            >
              {String(name)}
            </button>
          ))}
        </div>
        <Link className="button" to="/">
          Skip and open my workspace
        </Link>
      </section>
    </>
  );
}
