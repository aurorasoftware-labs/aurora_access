import { emitReceipt } from "./finish/tracking";
import { normalizeText } from "./advanced/core";
import { auth } from "./auth";
import { preferences, type defaults } from "../../../packages/shared";
async function database() {
  if (!auth?.currentUser) throw Error("Sign in to use cloud storage.");
  const sdk = await import("firebase/firestore");
  return { sdk, db: sdk.getFirestore(auth.app), uid: auth.currentUser.uid };
}
export async function savePreferences(p: typeof defaults) {
  const { sdk, db, uid } = await database();
  await sdk.setDoc(sdk.doc(db, "users", uid), {
    preferences: JSON.stringify(p),
    updatedAt: Date.now(),
  });
  emitReceipt({
    operation: "Save account preferences",
    destination: "cloud",
    status: "completed",
    characters: JSON.stringify(p).length,
    storage: "Private Firebase preferences until deleted",
  });
}
export async function loadPreferences() {
  const { sdk, db, uid } = await database();
  const p = await sdk.getDoc(sdk.doc(db, "users", uid));
  return p.exists() ? preferences(JSON.parse(p.data().preferences)) : null;
}
export async function saveContent(text: string, title: string) {
  const { sdk, db, uid } = await database();
  if (!text.trim() || text.length > 100000)
    throw Error("Save 1–100,000 characters.");
  const existing = await sdk.getDocs(
    sdk.query(sdk.collection(db, "users", uid, "saved"), sdk.limit(1000)),
  );
  if (
    existing.docs.some(
      (d) => normalizeText(d.data().text || "") === normalizeText(text),
    )
  )
    throw Error("This document is already in your cloud library.");
  await sdk.setDoc(sdk.doc(sdk.collection(db, "users", uid, "saved")), {
    text,
    title: title.slice(0, 120) || "Untitled content",
    createdAt: Date.now(),
  });
  emitReceipt({
    operation: "Save private document",
    destination: "cloud",
    status: "completed",
    characters: text.length,
    storage: "Private Firebase saved text until deleted",
  });
}
export async function recordHistory(tool: string) {
  if (
    localStorage.getItem("aurora.history") !== "enabled" ||
    !auth?.currentUser
  )
    return;
  const { sdk, db, uid } = await database();
  await sdk.setDoc(sdk.doc(sdk.collection(db, "users", uid, "history")), {
    tool,
    createdAt: Date.now(),
  });
}
export async function listItems(kind: "saved" | "history") {
  const { sdk, db, uid } = await database();
  const data = await sdk.getDocs(
    sdk.query(sdk.collection(db, "users", uid, kind), sdk.limit(100)),
  );
  return data.docs.map((d) => ({ id: d.id, ...d.data() })) as {
    id: string;
    text?: string;
    title?: string;
    tool?: string;
    createdAt: number;
  }[];
}
export async function removeItem(kind: string, id: string) {
  const { sdk, db, uid } = await database();
  await sdk.deleteDoc(sdk.doc(db, "users", uid, kind, id));
}
export async function clearAccountData() {
  const { sdk, db, uid } = await database();
  for (const name of [
    "saved",
    "history",
    "feedback",
    "bookmarks",
    "settings",
  ]) {
    while (true) {
      const snapshot = await sdk.getDocs(
        sdk.query(sdk.collection(db, "users", uid, name), sdk.limit(100)),
      );
      if (snapshot.empty) break;
      const batch = sdk.writeBatch(db);
      snapshot.docs.forEach((d) => batch.delete(d.ref));
      await batch.commit();
    }
  }
  await sdk.deleteDoc(sdk.doc(db, "users", uid));
  localStorage.removeItem("aurora.reading");
}
