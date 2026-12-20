import { useEffect } from "react";
import { preparePrivateSession, scope } from "./local";
export default function AdvancedRuntime() {
  const uid = scope();
  useEffect(() => {
    try {
      preparePrivateSession();
    } catch {}
  }, [uid]);
  return null;
}
