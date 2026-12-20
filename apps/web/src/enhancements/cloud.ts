import { auth } from "../auth";
export type Bookmark = {
  id: string;
  title: string;
  text: string;
  position: number;
  updatedAt: number;
};
export async function cloudBookmarks(
  action: "load" | "save" | "delete",
  value?: Bookmark,
) {
  if (!auth?.currentUser) throw Error("Sign in to sync reading bookmarks.");
  const sdk = await import("firebase/firestore");
  const db = sdk.getFirestore(auth.app);
  const uid = auth.currentUser.uid;
  if (action === "load") {
    const result = await sdk.getDocs(
      sdk.query(
        sdk.collection(db, "users", uid, "bookmarks"),
        sdk.orderBy("updatedAt", "desc"),
        sdk.limit(50),
      ),
    );
    return result.docs.map((doc) => ({
      ...doc.data(),
      id: doc.id,
    })) as Bookmark[];
  }
  if (!value) throw Error("Choose a bookmark");
  const ref = sdk.doc(db, "users", uid, "bookmarks", value.id);
  if (action === "delete") await sdk.deleteDoc(ref);
  else await sdk.setDoc(ref, value);
  return [];
}
