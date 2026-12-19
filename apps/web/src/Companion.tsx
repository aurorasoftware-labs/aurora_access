import { Link } from "react-router-dom";
export default function Companion() {
  return (
    <>
      <h1>Read other Windows apps directly.</h1>
      <section className="panel">
        <p>
          The Aurora Access Windows companion reads text exposed by another
          app’s accessibility interface and speaks it using installed voices. No
          screenshots or AI keys are needed for this local reader.
        </p>
        <ol>
          <li>
            Open the repository’s build workflow and download the Windows
            companion artifact from a successful run.
          </li>
          <li>Launch the reader on your Windows device.</li>
          <li>
            Choose a window, then select Read application. Use Pause, Resume or
            Stop at any time.
          </li>
        </ol>
        <a
          className="button"
          href="https://github.com/aurorasoftware-labs/aurora_access/actions/workflows/build.yml"
        >
          Get the Windows build
        </a>
        <p>
          Builds are currently unsigned. Do not bypass Windows security
          warnings; use your organisation’s approved installation process.
          Support depends on the other app’s accessibility interface. Cross-app
          text extraction was verified with a synthetic Notepad sample; broader
          compatibility is still being evaluated.
        </p>
        <Link className="button" to="/screen">
          Use browser Screen Assist instead
        </Link>
      </section>
    </>
  );
}
