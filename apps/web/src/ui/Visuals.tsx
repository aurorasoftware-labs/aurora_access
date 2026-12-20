import {
  BookOpen,
  Mic,
  Eye,
  Languages,
  Sparkles,
  FileText,
  ShieldCheck,
  SlidersHorizontal,
  GraduationCap,
  Library,
  ArrowUpRight,
  type LucideIcon,
} from "lucide-react";
export function toolLook(path: string): {
  Icon: LucideIcon;
  tone: string;
  label: string;
} {
  if (/captions|transcripts|speech|media/.test(path))
    return { Icon: Mic, tone: "clay", label: "Listen & connect" };
  if (/vision|screen/.test(path))
    return { Icon: Eye, tone: "lavender", label: "See & understand" };
  if (/translate/.test(path))
    return { Icon: Languages, tone: "butter", label: "Across languages" };
  if (/study|learn|goals|practice/.test(path))
    return { Icon: GraduationCap, tone: "mint", label: "Learn at your pace" };
  if (/privacy|audit|management/.test(path))
    return { Icon: ShieldCheck, tone: "blue", label: "Confidence & control" };
  if (/settings|workspace/.test(path))
    return {
      Icon: SlidersHorizontal,
      tone: "lavender",
      label: "Make it yours",
    };
  if (/library|bookmarks|saved/.test(path))
    return { Icon: Library, tone: "butter", label: "Keep what matters" };
  if (/documents|export/.test(path))
    return { Icon: FileText, tone: "clay", label: "Work with documents" };
  if (/reader/.test(path))
    return { Icon: BookOpen, tone: "mint", label: "Read your way" };
  return { Icon: Sparkles, tone: "mint", label: "Your workspace" };
}
export function ToolBadge({
  path,
  size = 24,
}: {
  path: string;
  size?: number;
}) {
  const { Icon, tone } = toolLook(path);
  return (
    <span className={"visual-icon tone-" + tone}>
      <Icon size={size} strokeWidth={1.7} aria-hidden="true" />
    </span>
  );
}
export function MiniArt({
  kind = "read",
}: {
  kind?: "read" | "listen" | "see";
}) {
  return (
    <div className={"mini-art mini-art-" + kind} aria-hidden="true">
      {kind === "read" ? (
        <>
          <span className="mini-page">
            <i />
            <i />
            <i />
            <i />
            <i />
          </span>
          <span className="mini-bookmark" />
        </>
      ) : kind === "listen" ? (
        <div className="mini-wave">
          {[14, 30, 46, 25, 55, 39, 23, 44, 31, 16].map((h, i) => (
            <i style={{ height: h }} key={i} />
          ))}
        </div>
      ) : (
        <div className="mini-picture">
          <span />
          <i />
        </div>
      )}
    </div>
  );
}
export function ClarityArt() {
  return (
    <div className="clarity-art" aria-hidden="true">
      <span className="art-orbit orbit-one" />
      <span className="art-orbit orbit-two" />
      <div className="floating-note note-back">
        <span className="note-dots">
          <i />
          <i />
          <i />
        </span>
        <span className="note-lines">
          <i />
          <i />
          <i />
        </span>
      </div>
      <div className="floating-note note-front">
        <div className="note-label">
          <BookOpen size={16} /> A DIFFERENT WAY TO READ
        </div>
        <p>
          Good ideas.
          <br />
          <em>Open to everyone.</em>
        </p>
        <span className="note-highlight" />
        <span className="note-lines">
          <i />
          <i />
        </span>
        <div className="note-player">
          <span className="player-triangle" />
          <span className="player-wave">
            {[8, 15, 23, 12, 29, 18, 9, 22, 15, 10, 19, 27, 13, 8].map(
              (h, i) => (
                <i style={{ height: h }} key={i} />
              ),
            )}
          </span>
          <span>01:24</span>
        </div>
      </div>
      <span className="art-sticker">
        <Sparkles size={18} />
        Made for your pace
      </span>
      <span className="art-star star-one">✳</span>
      <span className="art-star star-two">✦</span>
    </div>
  );
}
export function CardArrow() {
  return <ArrowUpRight size={20} aria-hidden="true" />;
}
