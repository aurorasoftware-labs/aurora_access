import { auth } from "../auth";
export type Profile = {
  name: string;
  purpose: string;
  setupComplete: boolean;
  language: string;
};
export async function cloud() {
  if (!auth?.currentUser) throw Error("Sign in to use account storage.");
  const sdk = await import("firebase/firestore");
  return { sdk, db: sdk.getFirestore(auth.app), uid: auth.currentUser.uid };
}
export async function loadProfile() {
  const { sdk, db, uid } = await cloud();
  const d = await sdk.getDoc(sdk.doc(db, "users", uid, "settings", "profile"));
  return d.exists() ? (d.data() as Profile) : null;
}
export async function saveProfile(profile: Profile) {
  const { sdk, db, uid } = await cloud();
  await sdk.setDoc(sdk.doc(db, "users", uid, "settings", "profile"), {
    name: profile.name.slice(0, 80),
    purpose: profile.purpose.slice(0, 120),
    language: profile.language.slice(0, 60),
    setupComplete: profile.setupComplete,
    updatedAt: Date.now(),
  });
}
export async function accountExport() {
  const { sdk, db, uid } = await cloud();
  const profile = await sdk.getDoc(sdk.doc(db, "users", uid));
  const output: Record<string, unknown> = {
    version: 1,
    exportedAt: new Date().toISOString(),
    account: {
      uid,
      email: auth?.currentUser?.email,
      displayName: auth?.currentUser?.displayName,
    },
    preferences: profile.exists() ? profile.data() : null,
  };
  for (const kind of [
    "saved",
    "history",
    "feedback",
    "bookmarks",
    "settings",
  ]) {
    const docs = await sdk.getDocs(sdk.collection(db, "users", uid, kind));
    output[kind] = docs.docs.map((d) => ({ id: d.id, ...d.data() }));
  }
  const posted = await sdk.getDocs(
    sdk.query(
      sdk.collection(db, "featureRequests"),
      sdk.where("authorUid", "==", uid),
    ),
  );
  output.featureRequests = posted.docs.map((d) => ({ id: d.id, ...d.data() }));
  return output;
}
