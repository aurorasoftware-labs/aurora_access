import { useEffect, useState } from "react";
import { cloud } from "./cloud";
import { auth } from "../auth";
import { useMessage } from "./local";
type RequestItem = {
  id: string;
  title: string;
  body: string;
  status: string;
  authorUid: string;
};
export default function Community() {
  const [items, setItems] = useState<RequestItem[]>([]);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [publicConsent, setPublicConsent] = useState(false);
  const [votes, setVotes] = useState<Record<string, number>>({});
  const [mine, setMine] = useState<Record<string, boolean>>({});
  const [admin, setAdmin] = useState(false);
  const [busy, setBusy] = useState(false);
  const m = useMessage();
  async function database() {
    const sdk = await import("firebase/firestore");
    if (!auth?.currentUser)
      throw Error("Sign in to view the shared feature board.");
    return { sdk, db: sdk.getFirestore(auth.app) };
  }
  async function refresh() {
    setBusy(true);
    try {
      const { sdk, db } = await database();
      const records = await sdk.getDocs(
        sdk.query(
          sdk.collection(db, "featureRequests"),
          sdk.orderBy("createdAt", "desc"),
          sdk.limit(50),
        ),
      );
      const list = records.docs.map(
        (d) => ({ id: d.id, ...d.data() }) as RequestItem,
      );
      setItems(list);
      setVotes({});
      setMine({});
      m.setMessage(
        "Latest 50 suggestions loaded. Select a suggestion to load votes.",
      );
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    void m.run(refresh);
    if (auth?.currentUser)
      void auth.currentUser
        .getIdTokenResult()
        .then((t) => setAdmin(t.claims.admin === true));
  }, []);
  async function loadVotes(id: string) {
    const { sdk, db } = await database();
    const count = await sdk.getCountFromServer(
      sdk.collection(db, "featureRequests", id, "votes"),
    );
    setVotes((v) => ({ ...v, [id]: count.data().count }));
    if (auth?.currentUser) {
      const own = await sdk.getDoc(
        sdk.doc(db, "featureRequests", id, "votes", auth.currentUser.uid),
      );
      setMine((v) => ({ ...v, [id]: own.exists() }));
    }
  }
  return (
    <section className="panel">
      <p>
        Suggestions and vote totals are shared with other signed-in users. Sign
        in to post or vote. Do not post personal information, credentials or
        private documents. Development statuses can be changed only by verified
        administrators.
      </p>
      <label>
        Suggestion title
        <input
          value={title}
          maxLength={120}
          onChange={(e) => setTitle(e.target.value)}
        />
      </label>
      <label>
        Describe the feature
        <textarea
          value={body}
          maxLength={1500}
          onChange={(e) => setBody(e.target.value)}
        />
      </label>
      <label>
        <input
          type="checkbox"
          checked={publicConsent}
          onChange={(e) => setPublicConsent(e.target.checked)}
        />
        Publish this suggestion publicly
      </label>
      <button
        disabled={
          !auth?.currentUser ||
          !title.trim() ||
          !body.trim() ||
          !publicConsent ||
          busy
        }
        onClick={() =>
          m.run(async () => {
            setBusy(true);
            try {
              const { sdk, db, uid } = await cloud();
              await sdk.addDoc(sdk.collection(db, "featureRequests"), {
                title: title.trim(),
                body: body.trim(),
                status: "proposed",
                authorUid: uid,
                createdAt: sdk.serverTimestamp(),
              });
              setTitle("");
              setBody("");
              setPublicConsent(false);
              await refresh();
            } finally {
              setBusy(false);
            }
          })
        }
      >
        Post suggestion
      </button>
      <button disabled={busy} onClick={() => m.run(refresh)}>
        Refresh board
      </button>
      {items.map((item) => (
        <article key={item.id} className="finding">
          <h2>{item.title}</h2>
          <p>{item.body}</p>
          <p>
            Status: {item.status} · Votes: {votes[item.id] ?? "not loaded"}
          </p>
          <button onClick={() => m.run(() => loadVotes(item.id))}>
            Load vote total
          </button>
          <button
            disabled={!auth?.currentUser || mine[item.id] === undefined}
            onClick={() =>
              m.run(async () => {
                const { sdk, db, uid } = await cloud();
                const ref = sdk.doc(
                  db,
                  "featureRequests",
                  item.id,
                  "votes",
                  uid,
                );
                if (mine[item.id]) await sdk.deleteDoc(ref);
                else
                  await sdk.setDoc(ref, { createdAt: sdk.serverTimestamp() });
                await loadVotes(item.id);
              })
            }
          >
            {mine[item.id] ? "Remove my vote" : "Vote for this"}
          </button>
          {admin && (
            <label>
              Development status
              <select
                value={item.status}
                onChange={(e) => {
                  const status = e.target.value;
                  void m.run(async () => {
                    const { sdk, db } = await cloud();
                    await sdk.updateDoc(
                      sdk.doc(db, "featureRequests", item.id),
                      { status },
                    );
                    setItems(
                      items.map((i) =>
                        i.id === item.id ? { ...i, status } : i,
                      ),
                    );
                  });
                }}
              >
                {[
                  "proposed",
                  "planned",
                  "building",
                  "released",
                  "declined",
                ].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
          )}
        </article>
      ))}
      <p role="status">{m.message}</p>
    </section>
  );
}
