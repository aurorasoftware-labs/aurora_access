import { Link } from "react-router-dom";
import { finalRoutes } from "./core";
import HomeTools, { type FinishProps } from "./HomeTools";
import ReviewTools from "./ReviewTools";
import PrepareTools from "./PrepareTools";
import Lesson from "./Lesson";
import SubtitleTranslate from "./SubtitleTranslate";
import ExportTools from "./ExportTools";
export default function FinalPage(props: FinishProps) {
  const title =
    finalRoutes.find(([path]) => path === props.path)?.[1] || "Workspace";
  const body = [
    "/start",
    "/home",
    "/settings/workspace",
    "/workspace/history",
    "/library/search",
  ].includes(props.path) ? (
    <HomeTools {...props} />
  ) : ["/review/meaning", "/privacy/receipt", "/documents/coverage"].includes(
      props.path,
    ) ? (
    <ReviewTools {...props} />
  ) : ["/documents/select", "/reader/proofread"].includes(props.path) ? (
    <PrepareTools {...props} />
  ) : props.path === "/learn" ? (
    <Lesson {...props} />
  ) : props.path === "/transcripts/translate" ? (
    <SubtitleTranslate />
  ) : (
    <ExportTools {...props} />
  );
  return (
    <>
      {props.path !== "/home" && (
        <div className="page-title no-print">
          <div>
            <div className="eyebrow">YOUR AURORA WORKSPACE</div>
            <h1>{title}</h1>
            <p>
              <Link to="/home">Your home</Link> ·{" "}
              <Link to="/tools">All tools</Link>
            </p>
          </div>
        </div>
      )}
      {body}
    </>
  );
}
