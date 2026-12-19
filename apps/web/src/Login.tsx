import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
} from "firebase/auth";
import { auth } from "./auth";

export default function Login({ onGuest }: { onGuest: () => void }) {
  const [mode, setMode] = useState<"signin" | "signup" | "reset">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const title =
    mode === "signup"
      ? "Create your account"
      : mode === "reset"
        ? "Reset your password"
        : "Sign in";
  async function run(action: () => Promise<unknown>) {
    if (!auth) {
      setMessage(
        "Sign-in is unavailable. Please try again later or continue as a guest.",
      );
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      await action();
    } catch {
      setMessage(
        "We couldn’t complete that request. Check your details and try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  function submit(event: FormEvent) {
    event.preventDefault();
    void run(async () => {
      if (mode === "reset") {
        await sendPasswordResetEmail(auth!, email);
        setMessage(
          "If an account matches this email, you’ll receive a password reset link.",
        );
      } else if (mode === "signup") {
        const result = await createUserWithEmailAndPassword(
          auth!,
          email,
          password,
        );
        await sendEmailVerification(result.user);
      } else await signInWithEmailAndPassword(auth!, email, password);
    });
  }
  function changeMode(next: typeof mode) {
    setMode(next);
    setMessage("");
    setPassword("");
  }
  return (
    <main className="auth-screen" id="main">
      <section className="auth-card" aria-labelledby="auth-title">
        <header className="auth-brand">
          <img src="/icon.svg" alt="" />
          <div>
            <h1 id="auth-title">{title}</h1>
            <p>Your Aurora Access workspace</p>
          </div>
        </header>
        <form onSubmit={submit}>
          <label htmlFor="login-email">Email</label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={busy}
          />
          {mode !== "reset" && (
            <>
              <div className="auth-password-label">
                <label htmlFor="login-password">Password</label>
                {mode === "signin" && (
                  <button
                    className="auth-link"
                    type="button"
                    onClick={() => changeMode("reset")}
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <input
                id="login-password"
                type="password"
                autoComplete={
                  mode === "signup" ? "new-password" : "current-password"
                }
                minLength={mode === "signup" ? 8 : undefined}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={busy}
              />
            </>
          )}
          <button
            className="auth-submit"
            type="submit"
            disabled={busy || !auth}
          >
            {busy
              ? "Please wait…"
              : mode === "reset"
                ? "Send reset link"
                : title}
          </button>
        </form>
        {message && (
          <p className="auth-message" role="status">
            {message}
          </p>
        )}
        {!auth && (
          <p className="auth-message" role="status">
            Sign-in is currently unavailable. You can explore as a guest.
          </p>
        )}
        {mode !== "reset" && (
          <>
            <div className="auth-divider">Or continue with</div>
            <button
              className="auth-google"
              disabled={busy || !auth}
              onClick={() =>
                void run(() => signInWithPopup(auth!, new GoogleAuthProvider()))
              }
            >
              Google
            </button>
            <p className="auth-note">
              Sign in to save your preferences and accessible content across
              devices.
            </p>
          </>
        )}
        <p className="auth-switch">
          {mode === "signin" ? (
            <>
              No account?{" "}
              <button
                className="auth-link"
                onClick={() => changeMode("signup")}
              >
                Create one
              </button>
            </>
          ) : (
            <button className="auth-link" onClick={() => changeMode("signin")}>
              Back to sign in
            </button>
          )}
        </p>
        <button
          className="auth-link auth-guest"
          onClick={onGuest}
          disabled={busy}
        >
          Continue as guest
        </button>
        <p className="auth-guest-note">
          Guest content is not saved to an account. Export your work before
          leaving. Personal API keys stay in memory and clear when you reload.
        </p>
        <Link className="auth-demo" to="/demo">
          Try the demo
        </Link>
        <footer className="auth-footer">
          <Link to="/privacy">Privacy</Link>
          <Link to="/terms">Terms</Link>
          <Link to="/help">Help</Link>
        </footer>
      </section>
    </main>
  );
}
