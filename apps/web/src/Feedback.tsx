import { useEffect, useState } from "react";
import { auth } from "./auth";
type Entry = { id: string; path: string; message: string; createdAt: number };
export async function feedbackEntries(admin = false) {
  if (!auth?.currentUser) throw Error("Sign in to access feedback.");
  const sdk = await import("firebase/firestore");
  const db = sdk.getFirestore(auth.app);
  const source = admin
    ? sdk.collectionGroup(db, "feedback")
    : sdk.collection(db, "users", auth.currentUser.uid, "feedback");
  const result = await sdk.getDocs(sdk.query(source, sdk.limit(100)));
  return result.docs.map((d) => ({
    id: d.id,
    path: d.ref.path,
    ...d.data(),
  })) as Entry[];
}
export async function deleteFeedback(path: string) {
  if (!auth) throw Error("Sign in first.");
  const sdk = await import("firebase/firestore");
  await sdk.deleteDoc(sdk.doc(sdk.getFirestore(auth.app), path));
}
export function FeedbackList({ admin = false }: { admin?: boolean }) {
  const [items, setItems] = useState<Entry[]>([]);
  const [status, setStatus] = useState("");
  async function load() {
    try {
      setItems(await feedbackEntries(admin));
      setStatus("Feedback loaded.");
    } catch (e) {
      setStatus((e as Error).message);
    }
  }
  useEffect(() => {
    void load();
  }, [admin]);
  return (
    <section className="panel">
      <h2>{admin ? "Feedback management" : "Your feedback"}</h2>
      <button onClick={load}>Refresh feedback</button>
      <p role="status">{status}</p>
      {items.map((item) => (
        <article className="finding" key={item.path}>
          <p>{item.message}</p>
          <p>{new Date(item.createdAt).toLocaleString()}</p>
          <button
            onClick={async () => {
              try {
                await deleteFeedback(item.path);
                await load();
              } catch (e) {
                setStatus((e as Error).message);
              }
            }}
          >
            Delete feedback
          </button>
        </article>
      ))}
    </section>
  );
}
export default function Feedback() {
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  async function send() {
    setBusy(true);
    try {
      if (!auth?.currentUser)
        throw Error(
          "Sign in to submit private feedback, or use the GitHub issue link in Help.",
        );
      const sdk = await import("firebase/firestore");
      await sdk.addDoc(
        sdk.collection(
          sdk.getFirestore(auth.app),
          "users",
          auth.currentUser.uid,
          "feedback",
        ),
        { message: message.trim(), createdAt: Date.now() },
      );
      setMessage("");
      setStatus("Feedback submitted. Administrators can review this message.");
    } catch (e) {
      setStatus((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <h1>Contact and feedback</h1>
      <section className="panel">
        <p>
          Your submitted message will be visible to Aurora administrators until
          deleted. Do not include passwords, private documents or medical
          information.
        </p>
        <label>
          Feedback
          <textarea
            maxLength={4000}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />
        </label>
        <button disabled={busy || !message.trim()} onClick={send}>
          Submit feedback
        </button>
        <p role="status">{status}</p>
      </section>
      <FeedbackList />
    </>
  );
}
