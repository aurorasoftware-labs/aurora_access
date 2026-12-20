import { toolTitle } from "./finish/catalog";
import { emitReceipt, emitResult } from "./finish/tracking";
import { useWorkbench } from "./finish/state";
import { finalRoutes } from "./finish/core";
import { WorkspaceBar, SmartNavLink } from "./finish/navigation";
import { readLocal } from "./advanced/local";
import { applyPronunciations } from "./advanced/core";
import AdvancedRuntime from "./advanced/Runtime";
import { additionalRoutes } from "./advanced/core";
import { loadProfile } from "./advanced/cloud";
import AccessRuntime from "./enhancements/AccessRuntime";
import { useFeatures } from "./enhancements/state";
import {
  correctCaption,
  enhancementRoutes,
} from "../../../packages/shared/enhancements";
import PreferredVoice from "./PreferredVoice";
import Login from "./Login";
import {
  PersonalKeys,
  PersonalKeyHint,
  usePersonalProviders,
} from "./PersonalProviders";
import PublicPage from "./PublicPage";
import Companion from "./Companion";
import Status from "./Status";
import Onboarding from "./Onboarding";
import Feedback from "./Feedback";
import {
  extractDocument,
  documentSections,
  currentSentence,
} from "./documents";
import ScreenAssist from "./ScreenAssist";
import Demo from "./Demo";
import OCR from "./OCR";
import Library, { SaveButton, SyncPreferences } from "./Library";
import Admin from "./Admin";
import { clearAccountData, recordHistory, loadPreferences } from "./storage";
import { lazy, Suspense } from "react";
const FinalPage = lazy(() => import("./finish/FinalPage"));
const AdvancedPage = lazy(() => import("./advanced/AdvancedPage"));
const FeaturePage = lazy(() => import("./enhancements/FeaturePages"));
const ToolDirectory = lazy(() =>
  import("./enhancements/FeaturePages").then((module) => ({
    default: module.ToolDirectory,
  })),
);
const PageReview = lazy(() => import("./PageReview"));
const Media = lazy(() => import("./Media"));
const Audit = lazy(() => import("./Audit"));
const WebReader = lazy(() => import("./WebReader"));
import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  NavLink,
  Routes,
  Route,
  useLocation,
  useNavigate,
  Link,
  Navigate,
} from "react-router-dom";
import {
  LayoutDashboard,
  Eye,
  BookOpen,
  Mic,
  Languages,
  Sparkles,
  Settings,
  ArrowUpRight,
  ArrowRight,
  ShieldCheck,
  Volume2,
  FileText,
  GraduationCap,
  Sun,
  Menu,
  Download,
  Copy,
  Play,
  Pause,
  Square,
  Upload,
  Check,
  Headphones,
} from "lucide-react";
import {
  defaults,
  preferences,
  validateFile,
  subtitles,
  type Segment,
} from "../../../packages/shared";
import { auth } from "./auth";
import {
  onAuthStateChanged,
  sendEmailVerification,
  signOut,
  deleteUser,
  type User,
} from "firebase/auth";
const tools = [
  {
    id: "vision",
    name: "Aurora Vision",
    desc: "Turn images into understanding.",
    icon: Eye,
    color: "teal",
    tag: "IMAGE TO TEXT",
  },
  {
    id: "reader",
    name: "Aurora Reader",
    desc: "Give your words a voice.",
    icon: BookOpen,
    color: "coral",
    tag: "TEXT TO SPEECH",
  },
  {
    id: "captions",
    name: "Aurora Captions",
    desc: "Make every conversation visible.",
    icon: Mic,
    color: "amber",
    tag: "SPEECH TO TEXT",
  },
  {
    id: "simplify",
    name: "Aurora Simplify",
    desc: "Big ideas. Clearer words.",
    icon: Sparkles,
    color: "purple",
    tag: "UNDERSTAND MORE",
  },
  {
    id: "translate",
    name: "Aurora Translate",
    desc: "Let language open doors.",
    icon: Languages,
    color: "blue",
    tag: "CONNECT ACROSS LANGUAGES",
  },
];
const languages = [
  "English",
  "Hindi",
  "Marathi",
  "Gujarati",
  "Tamil",
  "Telugu",
  "Bengali",
];
const sample =
  "Photosynthesis is the process by which plants convert light energy into chemical energy. Chlorophyll in the leaves absorbs sunlight. Using water and carbon dioxide, plants produce glucose and release oxygen. This process supports most life on Earth.";
function download(text: string, name: string) {
  const url = URL.createObjectURL(
    new Blob([text], { type: "text/plain;charset=utf-8" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export default function App() {
  const [prefs, setPrefs] = useState(() => {
    try {
      return preferences(
        JSON.parse(localStorage.getItem("aurora.preferences") || "null"),
      );
    } catch {
      return defaults;
    }
  });
  const { capture, visit } = useWorkbench();
  const [text, setText] = useState("");
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [original, setOriginal] = useState("");
  const [result, setResult] = useState("");
  const [status, setStatus] = useState("");
  const [online, setOnline] = useState(navigator.onLine);
  const [menu, setMenu] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [setupState, setSetupState] = useState<
    "loading" | "needed" | "complete" | "error"
  >("loading");
  const { setProviders: clearProviders } = usePersonalProviders();
  const { setTimeline: clearTimeline, setStudy: clearStudy } = useFeatures();
  const previousUser = useRef<string | null>(null);
  const [authReady, setAuthReady] = useState(!auth);
  const [guest, setGuest] = useState(() => {
    try {
      return sessionStorage.getItem("aurora.guest") === "true";
    } catch {
      return false;
    }
  });
  function enterGuest() {
    setGuest(true);
    try {
      sessionStorage.setItem("aurora.guest", "true");
    } catch {}
  }
  const location = useLocation();
  const navigate = useNavigate();
  const main = useRef<HTMLElement>(null);
  useEffect(() => {
    try {
      localStorage.setItem("aurora.preferences", JSON.stringify(prefs));
    } catch {
      setStatus("Preferences could not be saved on this device.");
    }
    document.documentElement.dataset.theme = prefs.theme;
  }, [prefs]);
  useEffect(() => {
    if (auth)
      return onAuthStateChanged(auth, (next) => {
        if (previousUser.current !== next?.uid) {
          clearProviders([]);
          clearTimeline({ text: "", segments: [] });
          clearStudy({});
          setText("");
          setResult("");
        }
        previousUser.current = next?.uid || null;
        setUser(next);
        setSetupState(next ? "loading" : "complete");
        if (
          next &&
          !navigator.onLine &&
          localStorage.getItem("aurora.setup." + next.uid) === "complete"
        )
          setSetupState("complete");
        if (next && navigator.onLine) {
          const uid = next.uid;
          void loadProfile()
            .then((p) => {
              if (auth?.currentUser?.uid !== uid) return;
              if (p?.setupComplete)
                localStorage.setItem("aurora.setup." + uid, "complete");
              if (p?.setupComplete)
                void loadPreferences()
                  .then((value) => {
                    if (value && auth?.currentUser?.uid === uid)
                      setPrefs(value);
                  })
                  .catch(() => {});
              setSetupState(p?.setupComplete ? "complete" : "needed");
            })
            .catch(() => {
              if (auth?.currentUser?.uid === uid)
                setSetupState(
                  !navigator.onLine &&
                    localStorage.getItem("aurora.setup." + uid) === "complete"
                    ? "complete"
                    : "error",
                );
            });
        }
        if (next) {
          setGuest(false);
          try {
            sessionStorage.removeItem("aurora.guest");
          } catch {}
        }
        setAuthReady(true);
      });
  }, []);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
      window.speechSynthesis?.cancel();
    };
  }, []);
  useEffect(() => {
    const pageNames: Record<string, string> = {
      "/": "Your home",
      "/overview": "Overview",
      "/login": "Sign in",
      "/auth/login": "Sign in",
      "/settings": "Accessibility settings",
      "/classroom": "Classroom",
      "/account": "My account",
      "/admin": "Management",
      "/management": "Management",
      "/audit": "Accessibility audit",
      "/web": "Web Reader",
      "/media": "Media",
      "/demo": "Guided demo",
      "/status": "Service status",
      "/screen": "Screen Assist",
      "/companion": "Windows companion",
      "/welcome": "Quick setup",
      "/saved": "Saved content",
      "/history": "Processing history",
      "/feedback": "Feedback",
      "/privacy": "Privacy",
      "/terms": "Terms",
      "/about": "About",
      "/features": "Features",
      "/how-it-works": "How it works",
      "/faq": "FAQ",
      "/help": "Help",
      "/accessibility": "Accessibility statement",
    };
    document.title = `${[...enhancementRoutes, ...additionalRoutes, ...finalRoutes].find(([url]) => url === location.pathname)?.[1] || (location.pathname === "/tools" ? "Tool directory" : pageNames[location.pathname]) || tools.find((t) => location.pathname === "/" + t.id)?.name || "Workspace"} · Aurora Access`;
    setMenu(false);
    main.current?.focus();
  }, [location.pathname]);
  const publicEntry = [
    "/login",
    "/auth/login",
    "/demo",
    "/features",
    "/how-it-works",
    "/about",
    "/privacy",
    "/terms",
    "/accessibility",
    "/faq",
    "/help",
    "/status",
  ].includes(location.pathname);
  const returnTo =
    typeof location.state?.returnTo === "string" &&
    location.state.returnTo.startsWith("/") &&
    !location.state.returnTo.startsWith("//")
      ? location.state.returnTo
      : "/";
  useEffect(() => {
    function receive(event: MessageEvent) {
      const data = event.data;
      if (
        event.origin !== window.location.origin ||
        event.source !== window ||
        data?.type !== "AURORA_BROWSER_TEXT" ||
        typeof data.text !== "string" ||
        !data.text.trim() ||
        data.text.length > 100000 ||
        typeof data.nonce !== "string"
      )
        return;
      setText(data.text);
      setOriginal("");
      setResult("");
      setStatus(
        "Browser text imported locally. Review it before reading or processing.",
      );
      window.postMessage(
        { type: "AURORA_BROWSER_TEXT_ACK", nonce: data.nonce },
        window.location.origin,
      );
      navigate(
        ["/reader", "/simplify", "/translate"].includes(data.destination)
          ? data.destination
          : "/reader",
        { replace: true },
      );
    }
    window.addEventListener("message", receive);
    return () => window.removeEventListener("message", receive);
  }, [navigate]);
  useEffect(() => {
    const timer = setTimeout(
      () =>
        capture({
          source: text,
          output: result,
          original,
          at: Date.now(),
          label: result ? "Source and result" : "Source edit",
        }),
      350,
    );
    return () => clearTimeout(timer);
  }, [text, result, original, capture]);
  useEffect(() => {
    if (!publicEntry) visit(location.pathname);
  }, [location.pathname, publicEntry, visit]);
  function restoreWorkspace(v: {
    source: string;
    output: string;
    original: string;
  }) {
    setText(v.source);
    setResult(v.output);
    setOriginal(v.original);
  }
  function transfer(value: string, to: string) {
    setText(value);
    setResult("");
    navigate("/" + to);
  }
  const style = {
    "--base-size": prefs.size + "px",
    "--leading": prefs.spacing,
    "--letters": prefs.letters + "px",
    "--reading-font": (
      {
        system: "Inter, Segoe UI, Arial, sans-serif",
        serif: "Georgia, serif",
        mono: "Consolas, monospace",
      } as Record<string, string>
    )[prefs.font],
  } as CSSProperties;
  if (!authReady)
    return (
      <main className="auth-screen" aria-busy="true">
        <p role="status">Opening Aurora Access…</p>
      </main>
    );
  if (location.pathname === "/login" || location.pathname === "/auth/login") {
    if (user) return <Navigate to={returnTo} replace />;
    return (
      <Login
        onGuest={() => {
          enterGuest();
          navigate(returnTo, { replace: true });
        }}
      />
    );
  }
  if (!user && !guest && !publicEntry)
    return (
      <Navigate
        to="/login"
        replace
        state={{
          returnTo: location.pathname + location.search + location.hash,
        }}
      />
    );
  if (
    user &&
    !publicEntry &&
    location.pathname !== "/welcome" &&
    setupState === "loading"
  )
    return (
      <main className="auth-screen">
        <p role="status">Loading your workspace profile…</p>
      </main>
    );
  if (
    user &&
    !publicEntry &&
    location.pathname !== "/welcome" &&
    setupState === "needed"
  )
    return <Navigate to="/welcome" replace />;
  if (
    user &&
    !publicEntry &&
    location.pathname !== "/welcome" &&
    setupState === "error"
  )
    return (
      <main className="auth-screen">
        <h1>Profile connection unavailable</h1>
        <p>
          Reconnect to check your setup status, or open setup to save your
          profile.
        </p>
        <button
          onClick={() => {
            setSetupState("loading");
            void loadProfile()
              .then((p) =>
                setSetupState(p?.setupComplete ? "complete" : "needed"),
              )
              .catch(() => setSetupState("error"));
          }}
        >
          Retry
        </button>
        <Link to="/welcome">Open setup</Link>
      </main>
    );
  return (
    <div
      className={`app ${prefs.motion ? "" : "reduced-motion"} ${prefs.large ? "large-targets" : ""}`}
      style={style}
    >
      <AccessRuntime />
      <AdvancedRuntime />
      <a className="skip" href="#main">
        Skip to content
      </a>
      <aside className={menu ? "sidebar open" : "sidebar"}>
        <Link className="brand" to="/">
          <img src="/icon.svg" alt="" />
          <span>
            Aurora<span className="brand-light">Access</span>
            <small>BY AURORA SOFTWARE LABS</small>
          </span>
        </Link>
        <div className="nav-caption">MAKE MORE POSSIBLE</div>
        <nav aria-label="Main navigation">
          <SmartNavLink to="/home">
            <LayoutDashboard size={19} />
            Your home
          </SmartNavLink>
          <SmartNavLink to="/start">
            <Sparkles size={19} />
            Help me…
          </SmartNavLink>
          <SmartNavLink to="/tools">
            <LayoutDashboard size={19} />
            All tools
          </SmartNavLink>
          <SmartNavLink to="/overview" end>
            <LayoutDashboard size={19} />
            Overview
          </SmartNavLink>
          {tools.map((t) => (
            <SmartNavLink key={t.id} to={"/" + t.id}>
              <t.icon size={19} />
              {t.name.replace("Aurora ", "")}
            </SmartNavLink>
          ))}
          <div className="nav-section-label">YOUR COLLECTION</div>
          <SmartNavLink to="/saved">
            <FileText size={19} />
            Saved content
          </SmartNavLink>
          <SmartNavLink to="/demo">
            <GraduationCap size={19} />
            Guided demo
          </SmartNavLink>
          <details className="nav-more">
            <summary>
              <Menu size={19} />
              <span>More tools & resources</span>
            </summary>
            <div className="nav-more-links">
              <SmartNavLink to="/companion">
                <BookOpen size={19} />
                Windows companion
              </SmartNavLink>
              <SmartNavLink to="/screen">
                <Eye size={19} />
                Screen Assist
              </SmartNavLink>
              <SmartNavLink to="/status">
                <ShieldCheck size={19} />
                Service status
              </SmartNavLink>
              <SmartNavLink to="/welcome">
                <Settings size={19} />
                Quick setup
              </SmartNavLink>
              <SmartNavLink to="/feedback">
                <Headphones size={19} />
                Feedback
              </SmartNavLink>
              <SmartNavLink to="/history">
                <FileText size={19} />
                History
              </SmartNavLink>
              <SmartNavLink to="/admin">
                <ShieldCheck size={19} />
                Management
              </SmartNavLink>
              <SmartNavLink to="/web">
                <BookOpen size={19} />
                Web reader
              </SmartNavLink>
              <SmartNavLink to="/audit">
                <ShieldCheck size={19} />
                Accessibility audit
              </SmartNavLink>
              <SmartNavLink to="/media">
                <FileText size={19} />
                Media
              </SmartNavLink>
              <SmartNavLink to="/classroom">
                <GraduationCap size={19} />
                Classroom<span className="new">FOCUS</span>
              </SmartNavLink>
            </div>
          </details>
        </nav>
        <div className="sidebar-bottom">
          <Link className="sidebar-personalise" to="/settings/workspace">
            <Sparkles size={18} />
            <span>
              Your space. Your pace.<small>Make Aurora feel like you.</small>
            </span>
            <ArrowUpRight size={16} />
          </Link>
          <SmartNavLink to="/settings">
            <Settings size={18} />
            Accessibility settings
          </SmartNavLink>
          <SmartNavLink to="/help">
            <Headphones size={18} />
            Help & information
          </SmartNavLink>
          <div className="lab-credit">
            AURORA SOFTWARE LABS
            <br />
            <span>A digital world without barriers.</span>
          </div>
        </div>
      </aside>
      <div className="shell">
        <header className="topbar">
          <button
            className="mobile-menu icon-button"
            onClick={() => setMenu(!menu)}
            aria-label="Toggle navigation"
            aria-expanded={menu}
          >
            <Menu />
          </button>
          <div className="breadcrumb">
            Workspace <span>/</span>{" "}
            <strong>{toolTitle(location.pathname)}</strong>
          </div>
          <div className="top-actions">
            <VoiceControl
              navigate={navigate}
              prefs={prefs}
              setPrefs={setPrefs}
              status={setStatus}
            />
            <span className="connection">
              <i /> {online ? "You’re connected" : "You’re offline"}
            </span>
            <button
              className="icon-button"
              aria-label="Toggle dark mode"
              onClick={() =>
                setPrefs({
                  ...prefs,
                  theme: prefs.theme === "dark" ? "light" : "dark",
                })
              }
            >
              <Sun size={19} />
            </button>
            <Link
              className={user ? "profile" : "button primary"}
              to={user ? "/account" : "/login"}
            >
              {user && <span>A</span>}
              {user ? "My account" : "Sign in"}
            </Link>
          </div>
        </header>
        <main id="main" ref={main} tabIndex={-1}>
          <div role="status" className={status ? "notice" : "sr-only"}>
            {status}
          </div>
          {!online && (
            <p className="notice">
              Offline: local reading and preferences work. AI processing needs a
              connection.
            </p>
          )}
          <WorkspaceBar restore={restoreWorkspace} />
          <Routes>
            <Route path="/" element={<Navigate to="/home" replace />} />
            {finalRoutes.map(([path]) => (
              <Route
                key={path}
                path={path}
                element={
                  <Suspense fallback={<p role="status">Loading workspace…</p>}>
                    <FinalPage
                      key={path + user?.uid}
                      path={path}
                      text={text}
                      setText={setText}
                      output={result}
                      setOutput={setResult}
                      transfer={transfer}
                      restore={restoreWorkspace}
                    />
                  </Suspense>
                }
              />
            ))}
            <Route
              path="/tools"
              element={
                <Suspense
                  fallback={<p role="status">Loading tool directory…</p>}
                >
                  <ToolDirectory />
                </Suspense>
              }
            />
            {additionalRoutes.map(([path]) => (
              <Route
                key={path}
                path={path}
                element={
                  <Suspense fallback={<p role="status">Loading tool…</p>}>
                    <AdvancedPage
                      key={path + user?.uid}
                      path={path}
                      text={text}
                      setText={setText}
                      transfer={transfer}
                      prefs={prefs}
                      setPrefs={setPrefs}
                    />
                  </Suspense>
                }
              />
            ))}
            {enhancementRoutes.map(([path]) => (
              <Route
                key={path}
                path={path}
                element={
                  <Suspense fallback={<p role="status">Loading tool…</p>}>
                    <FeaturePage
                      key={path + user?.uid}
                      path={path}
                      text={text}
                      setText={setText}
                      transfer={transfer}
                    />
                  </Suspense>
                }
              />
            ))}
            {[
              "features",
              "how-it-works",
              "about",
              "privacy",
              "terms",
              "accessibility",
              "faq",
            ].map((page) => (
              <Route
                key={page}
                path={"/" + page}
                element={<PublicPage page={page} />}
              />
            ))}
            <Route path="/companion" element={<Companion />} />
            <Route path="/status" element={<Status />} />
            <Route
              path="/welcome"
              element={
                <Onboarding
                  prefs={prefs}
                  setPrefs={setPrefs}
                  onComplete={() => {
                    setSetupState("complete");
                    if (user)
                      localStorage.setItem(
                        "aurora.setup." + user.uid,
                        "complete",
                      );
                  }}
                />
              }
            />
            <Route path="/feedback" element={<Feedback />} />
            <Route
              path="/screen"
              element={<ScreenAssist transfer={transfer} />}
            />
            <Route
              path="/demo"
              element={
                <Demo
                  openMedia={(file) => {
                    setMediaFile(file);
                    navigate("/media");
                  }}
                />
              }
            />
            <Route
              path="/saved"
              element={<Library kind="saved" transfer={transfer} />}
            />
            <Route
              path="/history"
              element={<Library kind="history" transfer={transfer} />}
            />
            <Route path="/admin" element={<Admin />} />
            <Route path="/management" element={<Admin />} />
            <Route
              path="/overview"
              element={
                <>
                  <div className="eyebrow">ACCESSIBILITY, MADE PERSONAL</div>
                  <div className="page-title">
                    <div>
                      <h1>Your world. More accessible.</h1>
                      <p>
                        Read, listen and understand. In the way that works for
                        you.
                      </p>
                    </div>
                    <span className="date-label">
                      YOUR EVERYDAY ACCESSIBILITY COMPANION
                    </span>
                  </div>
                  <section className="hero">
                    <div className="hero-copy">
                      <span className="hero-label">
                        <span /> EVERY ABILITY. EVERY POSSIBILITY.
                      </span>
                      <h2>
                        A little support.
                        <br />A world of possibilities.
                      </h2>
                      <p>
                        Turn images into words, text into speech, and
                        conversations into captions. Your tools, together in one
                        calm space.
                      </p>
                      <Link className="button light" to="/reader">
                        Start with the Reader <ArrowRight size={17} />
                      </Link>
                      <span className="hero-note">
                        <ShieldCheck size={14} /> Free to explore. No account
                        required.
                      </span>
                    </div>
                    <div className="hero-art" aria-hidden="true">
                      <div className="orbit orbit-one" />
                      <div className="orbit orbit-two" />
                      <div className="art-card card-sound">
                        <Volume2 />
                        <div className="wave">▂ ▅ ▃ ▇ ▄ ▆ ▂ ▅ ▃</div>
                      </div>
                      <div className="art-main">
                        <img src="/icon.svg" alt="" />
                        <span>Access for everyone.</span>
                        <div className="art-line" />
                        <div className="art-line short" />
                      </div>
                      <div className="art-card card-caption">
                        <span className="cc">CC</span>Every word matters.
                      </div>
                      <div className="art-dot" />
                    </div>
                  </section>
                  <section aria-labelledby="tools-heading">
                    <div className="section-heading">
                      <h2 id="tools-heading">What would you like to do?</h2>
                      <span>Small tools. Meaningful possibilities.</span>
                    </div>
                    <div className="tool-grid">
                      {tools.map((t) => (
                        <Link
                          to={"/" + t.id}
                          className={"tool-card " + t.color}
                          key={t.id}
                        >
                          <div className="card-top">
                            <span className="tool-icon">
                              <t.icon size={24} />
                            </span>
                            <ArrowUpRight size={18} />
                          </div>
                          <span className="tool-tag">{t.tag}</span>
                          <h3>{t.name}</h3>
                          <p>{t.desc}</p>
                          <span className="card-link">
                            Open tool <ArrowRight size={15} />
                          </span>
                        </Link>
                      ))}
                    </div>
                  </section>
                  <div className="bottom-grid">
                    <section className="classroom-card">
                      <span className="classroom-icon">
                        <GraduationCap size={28} />
                      </span>
                      <div>
                        <span className="eyebrow">A SPACE FOR LEARNING</span>
                        <h2>Bring everyone into the classroom.</h2>
                        <p>
                          Read lesson notes, follow live captions and make
                          complex ideas clearer.
                        </p>
                        <Link to="/classroom">
                          Explore classroom mode <ArrowRight size={15} />
                        </Link>
                      </div>
                    </section>
                    <section className="preferences-card">
                      <Settings size={23} />
                      <h2>Make yourself comfortable.</h2>
                      <p>
                        Adjust text, contrast and reading preferences to make
                        this space yours.
                      </p>
                      <Link to="/settings">
                        Personalise your workspace <ArrowRight size={15} />
                      </Link>
                    </section>
                  </div>
                  <div className="trust-row">
                    <span>
                      <ShieldCheck size={17} /> Privacy comes first
                    </span>
                    <span>
                      <Check size={17} /> Keyboard friendly
                    </span>
                    <span>
                      <Languages size={17} /> Built for many languages
                    </span>
                    <Link to="/help">
                      About Aurora Access <ArrowUpRight size={14} />
                    </Link>
                  </div>
                </>
              }
            />
            <Route
              path="/web"
              element={
                <Suspense fallback={<p role="status">Loading web reader…</p>}>
                  <WebReader transfer={transfer} />
                </Suspense>
              }
            />
            <Route
              path="/audit"
              element={
                <Suspense fallback={<p role="status">Loading audit tools…</p>}>
                  <Audit />
                </Suspense>
              }
            />
            <Route
              path="/media"
              element={
                <Suspense fallback={<p role="status">Loading media tools…</p>}>
                  <Media
                    transfer={transfer}
                    initialFile={mediaFile}
                    onFileChange={setMediaFile}
                  />
                </Suspense>
              }
            />
            <Route
              path="/reader"
              element={
                <Reader
                  text={text}
                  setText={setText}
                  prefs={prefs}
                  status={setStatus}
                  transfer={transfer}
                />
              }
            />
            <Route
              path="/captions"
              element={
                <Captions
                  prefs={prefs}
                  status={setStatus}
                  transfer={transfer}
                />
              }
            />
            {["vision", "simplify", "translate"].map((kind) => (
              <Route
                key={kind}
                path={"/" + kind}
                element={
                  <Transform
                    kind={kind}
                    text={text}
                    setText={setText}
                    original={original}
                    setOriginal={setOriginal}
                    result={result}
                    setResult={setResult}
                    status={setStatus}
                    transfer={transfer}
                  />
                }
              />
            ))}
            <Route
              path="/settings"
              element={
                <>
                  <PageTitle
                    title="A space that works for you"
                    description="Choose what feels comfortable. Preferences are saved on this device."
                  />
                  <section className="panel settings-grid">
                    <label>
                      Readable font
                      <select
                        value={prefs.font}
                        onChange={(e) =>
                          setPrefs({ ...prefs, font: e.target.value })
                        }
                      >
                        <option value="system">System sans serif</option>
                        <option value="serif">Georgia serif</option>
                        <option value="mono">Monospaced</option>
                      </select>
                    </label>
                    <PreferredVoice
                      value={prefs.voice}
                      onChange={(voice) => setPrefs({ ...prefs, voice })}
                    />
                    <label>
                      Preferred spoken language
                      <select
                        value={prefs.language}
                        onChange={(e) =>
                          setPrefs({ ...prefs, language: e.target.value })
                        }
                      >
                        {[
                          "en-IN",
                          "hi-IN",
                          "mr-IN",
                          "gu-IN",
                          "ta-IN",
                          "te-IN",
                          "bn-IN",
                        ].map((l) => (
                          <option key={l}>{l}</option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Caption background
                      <select
                        value={prefs.captionBackground}
                        onChange={(e) =>
                          setPrefs({
                            ...prefs,
                            captionBackground: e.target.value as
                              "black" | "navy",
                          })
                        }
                      >
                        <option value="black">Black</option>
                        <option value="navy">Navy</option>
                      </select>
                    </label>
                    <label>
                      Appearance
                      <select
                        value={prefs.theme}
                        onChange={(e) =>
                          setPrefs({ ...prefs, theme: e.target.value })
                        }
                      >
                        <option value="light">Light</option>
                        <option value="dark">Dark</option>
                        <option value="contrast">High contrast</option>
                      </select>
                    </label>
                    {(
                      [
                        ["size", "Text size", 14, 28, 1],
                        ["spacing", "Line spacing", 1.4, 2.5, 0.05],
                        ["letters", "Letter spacing", 0, 3, 0.1],
                        ["rate", "Default speech speed", 0.5, 2, 0.1],
                        ["captionSize", "Caption text size", 20, 60, 2],
                      ] as const
                    ).map(([key, label, min, max, step]) => (
                      <label key={key}>
                        {label}: {prefs[key]}
                        <input
                          type="range"
                          min={min}
                          max={max}
                          step={step}
                          value={prefs[key]}
                          onChange={(e) =>
                            setPrefs({ ...prefs, [key]: +e.target.value })
                          }
                        />
                      </label>
                    ))}
                    <label>
                      <input
                        type="checkbox"
                        checked={!prefs.motion}
                        onChange={(e) =>
                          setPrefs({ ...prefs, motion: !e.target.checked })
                        }
                      />{" "}
                      Reduce motion
                    </label>
                    <label>
                      <input
                        type="checkbox"
                        checked={prefs.large}
                        onChange={(e) =>
                          setPrefs({ ...prefs, large: e.target.checked })
                        }
                      />{" "}
                      Larger interaction targets
                    </label>
                    <SyncPreferences prefs={prefs} setPrefs={setPrefs} />
                    <div className="actions">
                      {[
                        "Low vision",
                        "Caption focused",
                        "Reading focused",
                        "Reduced distraction",
                      ].map((name, i) => (
                        <button
                          key={name}
                          onClick={() =>
                            setPrefs({
                              ...defaults,
                              ...[
                                { size: 22, theme: "contrast", large: true },
                                { captionSize: 40, theme: "dark" },
                                { size: 20, spacing: 2 },
                                { motion: false, spacing: 1.8 },
                              ][i],
                            })
                          }
                        >
                          {name}
                        </button>
                      ))}
                    </div>
                    <button onClick={() => setPrefs({ ...defaults })}>
                      Reset preferences
                    </button>
                  </section>
                </>
              }
            />
            <Route
              path="/classroom"
              element={
                <>
                  <PageTitle
                    title="Everyone belongs in the lesson."
                    description="A focused workspace for accessible learning. The sample notes below are synthetic educational content."
                  />
                  <div className="panel">
                    <h2>Explore photosynthesis</h2>
                    <p>{sample}</p>
                    <div className="actions">
                      <button onClick={() => transfer(sample, "reader")}>
                        Read lesson aloud
                      </button>
                      <button onClick={() => transfer(sample, "simplify")}>
                        Simplify lesson
                      </button>
                      <button onClick={() => transfer(sample, "translate")}>
                        Translate lesson
                      </button>
                      <Link className="button" to="/captions">
                        Open live lecture captions
                      </Link>
                    </div>
                  </div>
                </>
              }
            />
            <Route
              path="/account"
              element={<Account user={user} status={setStatus} />}
            />
            <Route
              path="/help"
              element={
                <>
                  <PageTitle
                    title="Here to help you access more."
                    description="Aurora Access · Aurora Software Labs · TC3 — Accessible Everything"
                  />
                  <section className="panel prose">
                    <h2>How it works</h2>
                    <p>
                      Start as a guest. Choose Reader for local text and
                      document speech, Captions for supported browser speech
                      recognition, or an AI tool for image descriptions,
                      simplified text and translation.
                    </p>
                    <h2>Privacy & retention</h2>
                    <p>
                      Uploads and transformed content stay in memory and clear
                      when this page is reloaded. Preferences alone are saved
                      locally. AI tools send content to configured external
                      providers only after consent; their retention terms apply.
                      Browser speech recognition may send audio to the browser
                      vendor. No history or advertising trackers are enabled.
                    </p>
                    <h2>Accessibility statement</h2>
                    <p>
                      We target WCAG 2.2 AA with keyboard controls, semantic
                      structure and adjustable presentation. Full compliance has
                      not been verified. Speech features depend on browser and
                      installed voices.
                    </p>
                    <h2>Limitations & responsible use</h2>
                    <p>
                      AI descriptions can be wrong. Do not use them for traffic,
                      medication, emergencies or other safety decisions.
                      Translations and captions may contain errors. This is an
                      assistive tool; verify important information.
                    </p>
                    <h2>Terms</h2>
                    <p>
                      Only process material you have permission to use. Obtain
                      consent before captioning others. Service availability
                      depends on your browser and configured providers. No
                      accuracy or uninterrupted-service guarantee is made.
                    </p>
                    <h2>Feedback</h2>
                    <p>
                      Report issues through the project’s{" "}
                      <a href="https://github.com/aurorasoftware-labs/aurora_access/issues">
                        GitHub issue tracker
                      </a>
                      . Do not include private documents or credentials.
                    </p>
                  </section>
                </>
              }
            />
            <Route
              path="*"
              element={
                <>
                  <PageTitle
                    title="Page not found"
                    description="Choose a tool from the navigation."
                  />
                  <Link to="/">Return to overview</Link>
                </>
              }
            />
          </Routes>
          {new URLSearchParams(location.search).get("review") === "1" && (
            <Suspense fallback={<p>Loading release review…</p>}>
              <PageReview />
            </Suspense>
          )}
          <footer>
            <span>© {new Date().getFullYear()} Aurora Software Labs</span>
            <span>Thoughtfully built. Open to everyone.</span>
            <div className="actions">
              <Link to="/privacy">Privacy</Link>
              <Link to="/accessibility">Accessibility</Link>
              <Link to="/terms">Terms</Link>
              <Link to="/faq">FAQ</Link>
              <Link to="/about">About</Link>
            </div>
          </footer>
        </main>
      </div>
    </div>
  );
}
function PageTitle({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="page-title">
      <div>
        <div className="eyebrow">YOUR ACCESSIBILITY WORKSPACE</div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
    </div>
  );
}
function Output({
  text,
  status,
  transfer,
}: {
  text: string;
  status: (s: string) => void;
  transfer: (s: string, to: string) => void;
}) {
  return (
    <section className="panel">
      <h2>Your content</h2>
      <SaveButton text={text} />
      <p className="output">{text}</p>
      <div className="actions">
        <button
          onClick={() =>
            navigator.clipboard
              .writeText(text)
              .then(() => status("Copied to clipboard."))
              .catch(() =>
                status("Clipboard unavailable. Select and copy the content."),
              )
          }
        >
          <Copy size={16} />
          Copy
        </button>
        <button onClick={() => download(text, "aurora-content.txt")}>
          <Download size={16} />
          Download TXT
        </button>
        <button onClick={() => transfer(text, "reader")}>Read aloud</button>
        <button onClick={() => transfer(text, "simplify")}>Simplify</button>
        <button onClick={() => transfer(text, "translate")}>Translate</button>
      </div>
    </section>
  );
}
function Reader({
  text,
  setText,
  prefs,
  status,
  transfer,
}: {
  text: string;
  setText: (s: string) => void;
  prefs: typeof defaults;
  status: (s: string) => void;
  transfer: (s: string, to: string) => void;
}) {
  const { config } = useFeatures();
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voice, setVoice] = useState(prefs.voice);
  const [rate, setRate] = useState(prefs.rate);
  const [pitch, setPitch] = useState(1);
  const [volume, setVolume] = useState(1);
  const [active, setActive] = useState("");
  const [position, setPosition] = useState(0);
  const readingLocation = useLocation();
  useEffect(() => {
    const value = new URLSearchParams(readingLocation.search).get("position");
    if (value !== null && /^\d+$/.test(value))
      setPosition(Math.min(text.length, Number(value)));
  }, [readingLocation.search, text]);
  const [resume, setResume] = useState(false);
  const sections = documentSections(text);
  useEffect(() => {
    if (resume)
      try {
        localStorage.setItem(
          "aurora.reading",
          JSON.stringify({ text, position }),
        );
      } catch {
        status("Reading position could not be saved.");
      }
  }, [resume, text, position]);
  useEffect(() => {
    if (!("speechSynthesis" in window)) return;
    const update = () => setVoices(speechSynthesis.getVoices());
    update();
    speechSynthesis.addEventListener("voiceschanged", update);
    return () => {
      window.speechSynthesis?.cancel();
      speechSynthesis.removeEventListener("voiceschanged", update);
    };
  }, []);
  const extraction = useRef<AbortController | null>(null);
  const [extracting, setExtracting] = useState(false);
  useEffect(() => () => extraction.current?.abort(), []);
  async function extract(file: File) {
    setExtracting(true);
    extraction.current = new AbortController();
    try {
      const content = await extractDocument(
        file,
        status,
        extraction.current.signal,
        config.ocrLanguage,
      );
      setText(content);
      setPosition(0);
      status(
        "Document extracted locally. Review reading order and OCR accuracy.",
      );
    } catch (e) {
      status(
        (e as Error).name === "AbortError"
          ? "Extraction cancelled."
          : (e as Error).message,
      );
    } finally {
      setExtracting(false);
    }
  }
  function read() {
    if (!("speechSynthesis" in window)) {
      status(
        "Speech synthesis is unavailable. Export text for your device screen reader.",
      );
      return;
    }
    window.speechSynthesis?.cancel();
    const offset = position;
    const spoken = applyPronunciations(
      text.slice(offset),
      readLocal("pronunciation", []),
    );
    const utterance = new SpeechSynthesisUtterance(spoken.text);
    utterance.lang = prefs.language;
    utterance.rate = rate;
    utterance.pitch = pitch;
    utterance.volume = volume;
    utterance.voice = voices.find((v) => v.voiceURI === voice) ?? null;
    utterance.onboundary = (e) => {
      setPosition(offset + (spoken.positions[e.charIndex] ?? e.charIndex));
      setActive(
        currentSentence(
          text,
          offset + (spoken.positions[e.charIndex] ?? e.charIndex),
        ),
      );
    };
    utterance.onend = () => {
      status("Reading finished.");
      setActive("");
    };
    utterance.onerror = (event) => {
      if (!["canceled", "interrupted"].includes(event.error))
        status("Playback failed. Try an installed voice.");
    };
    speechSynthesis.speak(utterance);
    status("Reading aloud.");
  }
  useEffect(() => {
    const startReading = () => {
      if (text.trim()) read();
    };
    window.addEventListener("aurora-start-reading", startReading);
    return () =>
      window.removeEventListener("aurora-start-reading", startReading);
  }, [text, position, voice, rate, pitch, volume, prefs.language, voices]);
  return (
    <>
      <PageTitle
        title="Give your words a voice."
        description="Read text and documents aloud, at your pace. Your documents are processed on this device."
      />
      <OCR
        onText={(value) => {
          setText(value);
          setPosition(0);
        }}
      />
      <section className="panel">
        <div className="section-heading">
          <h2>Aurora Reader</h2>
          {extracting && (
            <button onClick={() => extraction.current?.abort()}>
              Cancel document extraction
            </button>
          )}
          <SaveButton text={text} />
          <button
            onClick={() => {
              setText(sample);
              setPosition(0);
            }}
          >
            Try sample notes
          </button>
        </div>
        <label className="upload">
          Open a document · PDF, DOCX, TXT, MD · max 5 MB
          <input
            type="file"
            accept=".pdf,.docx,.txt,.md"
            onChange={(e) => e.target.files?.[0] && extract(e.target.files[0])}
          />
        </label>
        <label>
          Your text
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste something you’d like to hear…"
          />
        </label>
        <nav aria-label="Document sections" className="document-sections">
          {sections.map((section, i) => (
            <button
              key={i}
              onClick={() => {
                setPosition(section.start);
                status("Selected section " + (i + 1));
              }}
            >
              Section {i + 1}: {section.title}
            </button>
          ))}
        </nav>
        <label>
          <input
            type="checkbox"
            checked={resume}
            onChange={(e) => {
              setResume(e.target.checked);
              if (!e.target.checked) localStorage.removeItem("aurora.reading");
            }}
          />
          Remember this document and position on this device
        </label>
        <button
          onClick={() => {
            try {
              const saved = JSON.parse(
                localStorage.getItem("aurora.reading") || "null",
              );
              if (saved) {
                setText(saved.text);
                setPosition(saved.position);
                setResume(true);
              } else status("No saved reading position.");
            } catch {
              status("Saved position unavailable.");
            }
          }}
        >
          Continue saved reading
        </button>
        <button onClick={() => setPosition(0)}>Start from beginning</button>
        <div className="settings-grid">
          <label>
            Voice
            <select value={voice} onChange={(e) => setVoice(e.target.value)}>
              <option value="">Device default</option>
              {voices.map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {v.name} · {v.lang}
                </option>
              ))}
            </select>
          </label>
          <label>
            Speed {rate}×
            <input
              type="range"
              min="0.5"
              max="2"
              step="0.1"
              value={rate}
              onChange={(e) => setRate(+e.target.value)}
            />
          </label>
          <label>
            Pitch {pitch}
            <input
              type="range"
              min="0.5"
              max="2"
              step="0.1"
              value={pitch}
              onChange={(e) => setPitch(+e.target.value)}
            />
          </label>
          <label>
            Volume {volume}
            <input
              type="range"
              min="0"
              max="1"
              step="0.1"
              value={volume}
              onChange={(e) => setVolume(+e.target.value)}
            />
          </label>
        </div>
        <div className="actions">
          <button className="primary" disabled={!text.trim()} onClick={read}>
            <Play size={16} />
            Read aloud
          </button>
          <button onClick={() => window.speechSynthesis?.pause()}>
            <Pause size={16} />
            Pause
          </button>
          <button onClick={() => window.speechSynthesis?.resume()}>
            Resume
          </button>
          <button
            onClick={() => {
              window.speechSynthesis?.cancel();
              status("Reading stopped.");
            }}
          >
            <Square size={16} />
            Stop
          </button>
          <button
            disabled={!text}
            onClick={() => download(text, "aurora-document.txt")}
          >
            Export text
          </button>
          <button disabled={!text} onClick={() => transfer(text, "simplify")}>
            Simplify text
          </button>
        </div>
        {active && <p className="notice">Reading: {active}</p>}
      </section>
    </>
  );
}
export type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult:
    | ((e: {
        resultIndex: number;
        results: {
          length: number;
          [i: number]: { isFinal: boolean; 0: { transcript: string } };
        };
      }) => void)
    | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};
function Captions({
  prefs,
  status,
  transfer,
}: {
  prefs: typeof defaults;
  status: (s: string) => void;
  transfer: (s: string, to: string) => void;
}) {
  const { config, setTimeline } = useFeatures();
  const recognition = useRef<Recognition | null>(null);
  const started = useRef(0);
  const [recording, setRecording] = useState(false);
  const [paused, setPaused] = useState(false);
  const [captionMode, setCaptionMode] = useState("Classroom");
  const [transcript, setTranscript] = useState("");
  const [interim, setInterim] = useState("");
  const [segments, setSegments] = useState<Segment[]>([]);
  const [language, setLanguage] = useState(prefs.language);
  const [size, setSize] = useState(prefs.captionSize);
  const display = useRef<HTMLDivElement>(null);
  useEffect(() => () => recognition.current?.abort(), []);
  useEffect(() => {
    setTimeline({ text: transcript, segments });
  }, [transcript, segments, setTimeline]);
  function start() {
    const ctor =
      (
        window as unknown as {
          SpeechRecognition?: new () => Recognition;
          webkitSpeechRecognition?: new () => Recognition;
        }
      ).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => Recognition })
        .webkitSpeechRecognition;
    if (!ctor) {
      status(
        "Live speech recognition is unavailable in this browser. Try Chrome or Edge, or paste an existing transcript below.",
      );
      return;
    }
    const r = new ctor();
    recognition.current = r;
    r.lang = language;
    const Phrase = (
      window as unknown as {
        SpeechRecognitionPhrase?: new (
          phrase: string,
          boost: number,
        ) => unknown;
      }
    ).SpeechRecognitionPhrase;
    if (Phrase && "phrases" in r) {
      try {
        (r as unknown as { phrases: unknown[] }).phrases =
          config.vocabulary.map((word) => new Phrase(word, 2));
      } catch {
        /* Browser contextual biasing is optional. */
      }
    }
    r.continuous = true;
    r.interimResults = true;
    started.current = Date.now() - (segments.at(-1)?.end ?? 0) * 1000;
    r.onresult = (e) => {
      let partial = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const text = correctCaption(
          e.results[i][0].transcript,
          config.corrections,
        );
        if (e.results[i].isFinal) {
          setTranscript((t) => t + (t ? " " : "") + text);
          const end = (Date.now() - started.current) / 1000;
          setSegments((s) => [
            ...s,
            {
              start: s.length ? s[s.length - 1].end : 0,
              end: Math.max(end, (s.at(-1)?.end ?? 0) + 0.1),
              text,
            },
          ]);
        } else partial += text;
      }
      setInterim(partial);
    };
    r.onerror = (e) => {
      status(
        `Captioning stopped: ${e.error}. Check microphone permissions or paste a transcript.`,
      );
      setRecording(false);
    };
    r.onend = () => {
      setRecording(false);
      setInterim("");
    };
    try {
      r.start();
      setRecording(true);
      setPaused(false);
      status("Microphone active. Listening for captions.");
    } catch {
      status("Could not start microphone. Try again.");
    }
  }
  return (
    <>
      <PageTitle
        title="Every word deserves to be seen."
        description="Live captions use your browser’s speech service. Audio may be processed by its vendor. Ask others for permission before recording."
      />
      <section className="panel">
        <div className="settings-grid">
          <label>
            Caption mode
            <select
              value={captionMode}
              onChange={(e) => setCaptionMode(e.target.value)}
            >
              {["Classroom", "Conversation", "Presentation", "Meeting"].map(
                (mode) => (
                  <option key={mode}>{mode}</option>
                ),
              )}
            </select>
          </label>
          <label>
            Spoken language
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              disabled={recording}
            >
              {[
                "en-IN",
                "hi-IN",
                "mr-IN",
                "gu-IN",
                "ta-IN",
                "te-IN",
                "bn-IN",
              ].map((l) => (
                <option key={l}>{l}</option>
              ))}
            </select>
          </label>
          <label>
            Caption size {size}px
            <input
              type="range"
              min="20"
              max="60"
              value={size}
              onChange={(e) => setSize(+e.target.value)}
            />
          </label>
        </div>
        <div
          className="caption-display"
          ref={display}
          style={{
            fontSize:
              captionMode === "Presentation" ? Math.max(size, 40) : size,
            background: prefs.captionBackground === "navy" ? "#10213f" : "#000",
            color: "#fff",
          }}
        >
          <span className="record-indicator" role="status">
            {recording ? "● Microphone active" : "Microphone off"}
          </span>
          <p>
            {interim ||
              (captionMode === "Conversation"
                ? segments
                    .slice(-3)
                    .map((segment) => segment.text)
                    .join(" ") || transcript
                : transcript) ||
              "Your words will appear here."}
          </p>
          {captionMode === "Meeting" && (
            <p className="muted">
              {segments.length} completed caption segments · no speaker
              identification
            </p>
          )}
        </div>
        <div className="actions">
          <button className="primary" disabled={recording} onClick={start}>
            <Mic size={16} />
            {paused ? "Resume captions" : "Start captions"}
          </button>
          <button
            disabled={!recording}
            onClick={() => {
              recognition.current?.stop();
              setRecording(false);
              setPaused(true);
              status("Captioning paused. Choose Resume captions to continue.");
            }}
          >
            Pause
          </button>
          <button
            disabled={!recording && !paused}
            onClick={() => {
              recognition.current?.stop();
              setRecording(false);
              setPaused(false);
              setInterim("");
              status("Captioning stopped. Your transcript remains available.");
            }}
          >
            Stop captions
          </button>
          <button
            onClick={() =>
              display.current
                ?.requestFullscreen()
                .catch(() => status("Fullscreen unavailable."))
            }
          >
            Full screen
          </button>
        </div>
        <label>
          Edit transcript
          <textarea
            value={transcript}
            onChange={(e) => {
              setTranscript(e.target.value);
              setSegments([]);
            }}
          />
        </label>
        <p className="muted">
          Timestamps are approximate browser capture times. Editing clears timed
          exports to avoid mismatched subtitles. Language availability depends
          on your browser.
        </p>
        <div className="actions">
          <button
            disabled={!transcript}
            onClick={() =>
              navigator.clipboard
                .writeText(transcript)
                .then(() => status("Transcript copied."))
                .catch(() =>
                  status(
                    "Clipboard is unavailable. Select the transcript text to copy it.",
                  ),
                )
            }
          >
            Copy transcript
          </button>
          <button
            disabled={!transcript}
            onClick={() => download(transcript, "aurora-transcript.txt")}
          >
            Export TXT
          </button>
          <button
            disabled={!segments.length}
            onClick={() => download(subtitles(segments), "aurora-captions.srt")}
          >
            Export SRT
          </button>
          <button
            disabled={!segments.length}
            onClick={() =>
              download(subtitles(segments, true), "aurora-captions.vtt")
            }
          >
            Export VTT
          </button>
          <button
            disabled={!transcript}
            onClick={() => transfer(transcript, "simplify")}
          >
            Simplify transcript
          </button>
        </div>
      </section>
    </>
  );
}
function Transform({
  kind,
  text,
  setText,
  original,
  setOriginal,
  result,
  setResult,
  status,
  transfer,
}: {
  kind: string;
  text: string;
  setText: (s: string) => void;
  original: string;
  setOriginal: (s: string) => void;
  result: string;
  setResult: (s: string) => void;
  status: (s: string) => void;
  transfer: (s: string, to: string) => void;
}) {
  const { providers } = usePersonalProviders();
  const [image, setImage] = useState("");
  const [mode, setMode] = useState(
    kind === "vision" ? "Quick description" : "Simple",
  );
  const [format, setFormat] = useState("rewrite");
  const [language, setLanguage] = useState("Hindi");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const abort = useRef<AbortController | null>(null);
  useEffect(() => () => abort.current?.abort(), []);
  async function load(file: File) {
    try {
      validateFile(file, "image");
      const reader = new FileReader();
      reader.onload = () => {
        setImage(String(reader.result));
        setResult("");
      };
      reader.readAsDataURL(file);
    } catch (e) {
      status((e as Error).message);
    }
  }
  async function run(operation = kind) {
    setBusy(true);
    setOriginal(text);
    setResult("");
    abort.current = new AbortController();
    const receipt = emitReceipt({
      operation,
      destination: "personal-provider",
      status: "started",
      characters: text.length,
      storage: "Memory processing; no automatic save",
    });
    try {
      const res = await fetch(
        (import.meta.env.VITE_API_URL || "") + "/api/process",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: abort.current.signal,
          body: JSON.stringify({
            operation,
            terminology:
              operation === "translate"
                ? readLocal("translation-glossary", [])
                : undefined,
            providers: providers.filter((p) => p.key),
            text,
            image: kind === "vision" ? image : undefined,
            mode,
            format,
            language,
            consent,
          }),
        },
      );
      const data = await res.json();
      if (!res.ok) throw Error(data.error || "Processing failed.");
      setResult(data.text);
      emitResult(text, data.text, operation);
      emitReceipt({
        id: receipt,
        operation,
        destination: "personal-provider",
        status: "completed",
        characters: text.length,
        provider: data.provider,
        storage: "Result in tab memory; provider retention terms apply",
      });
      void recordHistory(kind).catch(() =>
        status("Result ready; optional history could not be saved."),
      );
      status(`AI-generated output from ${data.provider}. Review for accuracy.`);
    } catch (e) {
      emitReceipt({
        id: receipt,
        operation,
        destination: "personal-provider",
        status: (e as Error).name === "AbortError" ? "cancelled" : "failed",
        characters: text.length,
        storage: "No automatic save; provider processing may have started",
      });
      status(
        (e as Error).name === "AbortError"
          ? "Processing cancelled."
          : (e as Error).message || "Unable to reach the API.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <PageTitle
        title={
          kind === "vision"
            ? "See more through words."
            : kind === "simplify"
              ? "Make room for understanding."
              : "Let language open doors."
        }
        description={
          kind === "vision"
            ? "Describe images, read visible text and explore visual information. AI can make mistakes; never rely on it for safety-critical decisions."
            : "Transform your content while keeping the original meaning. Review AI-generated results for accuracy."
        }
      />
      <section className="panel" aria-busy={busy}>
        {kind === "vision" ? (
          <>
            <label
              className="upload"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                if (e.dataTransfer.files[0]) load(e.dataTransfer.files[0]);
              }}
              onPaste={(e) => {
                const file = e.clipboardData.files[0];
                if (file) load(file);
              }}
            >
              <Upload />
              <strong>Select, drop or paste an image</strong>
              <span>
                PNG, JPEG, WebP · max 5 MB · paste while this area is focused
              </span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => e.target.files?.[0] && load(e.target.files[0])}
              />
            </label>
            <label>
              Take a photo (supported mobile devices)
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={(e) => e.target.files?.[0] && load(e.target.files[0])}
              />
            </label>
            {image && (
              <img
                className="image-preview"
                src={image}
                alt="Your uploaded image, awaiting description"
              />
            )}
            <label>
              Description mode
              <select value={mode} onChange={(e) => setMode(e.target.value)}>
                {[
                  "Quick description",
                  "Detailed description",
                  "Educational description",
                  "Document description",
                  "Chart and graph explanation",
                  "Accessible alternative text",
                  "Extract visible text",
                ].map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </label>
            <label>
              Question or focus (optional)
              <input
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="What would you like to understand?"
              />
            </label>
          </>
        ) : (
          <>
            <label>
              Original content
              <textarea
                value={text}
                maxLength={40000}
                onChange={(e) => setText(e.target.value)}
                placeholder="Paste your content here…"
              />
            </label>
            <button onClick={() => setText(sample)}>
              Use sample educational text
            </button>
            {kind === "translate" ? (
              <label>
                Translate into
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                >
                  {languages.map((l) => (
                    <option key={l}>{l}</option>
                  ))}
                </select>
              </label>
            ) : (
              <label>
                Reading mode
                <select value={mode} onChange={(e) => setMode(e.target.value)}>
                  {[
                    "Standard",
                    "Simple",
                    "Beginner-friendly",
                    "Student-friendly",
                    "Detailed explanation",
                  ].map((m) => (
                    <option key={m}>{m}</option>
                  ))}
                </select>
              </label>
            )}
          </>
        )}
        {kind === "simplify" && (
          <label>
            Output format
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value)}
              disabled={busy}
            >
              <option value="rewrite">Simplified text</option>
              <option value="takeaways">Key takeaways</option>
              <option value="glossary">Glossary of terms</option>
              <option value="steps">Step-by-step explanation</option>
            </select>
          </label>
        )}
        <PersonalKeyHint />
        <label className="consent">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
          />{" "}
          I agree to send this content to configured external AI providers for
          processing. Their retention terms apply.
        </label>
        <div className="actions">
          <button
            className="primary"
            disabled={
              busy || !consent || (kind === "vision" ? !image : !text.trim())
            }
            onClick={() => run()}
          >
            {busy
              ? "Processing…"
              : kind === "vision"
                ? "Describe image"
                : kind === "translate"
                  ? "Translate content"
                  : format === "glossary"
                    ? "Create glossary"
                    : format === "takeaways"
                      ? "Extract key takeaways"
                      : format === "steps"
                        ? "Explain step by step"
                        : "Simplify content"}
            <ArrowRight size={16} />
          </button>
          {kind === "simplify" && (
            <button
              disabled={!consent || !text || busy}
              onClick={() => run("summary")}
            >
              Summarise
            </button>
          )}
          {busy && (
            <button onClick={() => abort.current?.abort()}>Cancel</button>
          )}
        </div>
      </section>
      {result && (
        <>
          <p className="muted">
            AI-generated content · verify important information.
          </p>
          {original && kind !== "vision" && (
            <details className="panel">
              <summary>View original content</summary>
              <p className="output">{original}</p>
            </details>
          )}
          <Output text={result} status={status} transfer={transfer} />
        </>
      )}
    </>
  );
}
function Account({
  user,
  status,
}: {
  user: User | null;
  status: (s: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  async function action(fn: () => Promise<unknown>) {
    setBusy(true);
    try {
      await fn();
      status(
        "Account action completed. Check your inbox if an email was requested.",
      );
    } catch {
      status(
        "Account action failed. Please try again or sign in again for sensitive actions.",
      );
    } finally {
      setBusy(false);
    }
  }
  if (!user) return <Navigate to="/login" replace />;
  return (
    <>
      <PageTitle
        title="Your account"
        description="Manage your profile and personal API connections."
      />
      <section className="panel">
        <Link className="button" to="/management">
          Open management
        </Link>
        <p>
          Signed in as {user.email}. Email{" "}
          {user.emailVerified ? "verified" : "not verified"}.
        </p>
        <div className="actions">
          <button
            disabled={busy}
            onClick={() => action(() => sendEmailVerification(user))}
          >
            Send verification email
          </button>
          <button disabled={busy} onClick={() => action(() => signOut(auth!))}>
            Sign out
          </button>
          <button
            disabled={busy}
            onClick={() => {
              if (
                window.confirm(
                  "Permanently delete your account? This cannot be undone.",
                )
              )
                action(async () => {
                  await clearAccountData();
                  await deleteUser(user);
                });
            }}
          >
            Delete account
          </button>
        </div>
      </section>
      <Link className="button" to="/welcome">
        Edit profile and workspace setup
      </Link>
      <details className="panel">
        <summary>Use my own API connections</summary>
        <PersonalKeys />
      </details>
    </>
  );
}

function VoiceControl({
  navigate,
  prefs,
  setPrefs,
  status,
}: {
  navigate: (s: string) => void;
  prefs: typeof defaults;
  setPrefs: (p: typeof defaults) => void;
  status: (s: string) => void;
}) {
  const { config } = useFeatures();
  const [listening, setListening] = useState(false);
  const ref = useRef<Recognition | null>(null);
  useEffect(() => () => ref.current?.abort(), []);
  function start() {
    const win = window as unknown as {
      SpeechRecognition?: new () => Recognition;
      webkitSpeechRecognition?: new () => Recognition;
    };
    const C = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!C) {
      status(
        "Voice navigation is unavailable. Use the keyboard or navigation links.",
      );
      return;
    }
    const r = new C();
    ref.current = r;
    r.lang = prefs.language;
    r.continuous = false;
    r.interimResults = false;
    r.onresult = (e) => {
      const command = e.results[0][0].transcript
        .toLowerCase()
        .trim()
        .replace(/[.!?]$/, "");
      const commands: Record<string, string> = {
        "go home": "/",
        "open image reader": "/vision",
        "open document reader": "/reader",
        "open captions": "/captions",
        "open settings": "/settings",
        "show help": "/help",
      };
      const custom = config.voiceCommands[command];
      const allowed = [
        "/reader",
        "/vision",
        "/captions",
        "/simplify",
        "/translate",
        "/settings",
        "/tools",
        ...enhancementRoutes.map(([url]) => url),
        ...additionalRoutes.map(([url]) => url),
        ...finalRoutes.map(([url]) => url),
      ];
      if (custom && allowed.includes(custom)) navigate(custom);
      else if (Object.hasOwn(commands, command)) navigate(commands[command]);
      else if (command === "increase text size")
        setPrefs({ ...prefs, size: Math.min(28, prefs.size + 2) });
      else if (command === "enable high contrast")
        setPrefs({ ...prefs, theme: "contrast" });
      else if (command === "start reading")
        window.dispatchEvent(new Event("aurora-start-reading"));
      else if (command === "pause reading") window.speechSynthesis?.pause();
      else if (command === "stop reading") window.speechSynthesis?.cancel();
      else
        status(
          "Command not recognised. Say go home, open image reader, open document reader, open captions, open settings, show help, increase text size, enable high contrast, start reading, pause reading or stop reading.",
        );
    };
    r.onend = () => setListening(false);
    r.onerror = () => {
      setListening(false);
      status("Voice navigation stopped. Check microphone permission.");
    };
    try {
      r.start();
      setListening(true);
      status(
        "Voice navigation microphone active for one command. Audio may be processed by your browser vendor.",
      );
    } catch {
      status("Unable to start voice navigation.");
    }
  }
  return (
    <button
      className="icon-button"
      onClick={() => {
        if (listening) {
          ref.current?.abort();
          setListening(false);
        } else start();
      }}
      aria-label={
        listening
          ? "Stop voice navigation microphone"
          : "Start voice navigation microphone"
      }
      aria-pressed={listening}
    >
      <Mic size={18} />
      {listening && <span>Listening</span>}
    </button>
  );
}
