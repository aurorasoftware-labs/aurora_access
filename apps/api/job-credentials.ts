// Standard Web Crypto authenticated encryption for opt-in, temporary queued credentials.
export async function protect(value: string, encodedKey: string) {
  const raw = Uint8Array.from(atob(encodedKey), (c) => c.charCodeAt(0));
  if (raw.length !== 32)
    throw Error("Invalid job credential protection configuration.");
  const key = await crypto.subtle.importKey("raw", raw, "AES-GCM", false, [
    "encrypt",
  ]);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = new Uint8Array(
    await crypto.subtle.encrypt(
      { name: "AES-GCM", iv },
      key,
      new TextEncoder().encode(value),
    ),
  );
  return {
    iv: btoa(String.fromCharCode(...iv)),
    data: btoa(String.fromCharCode(...data)),
  };
}
export async function unprotect(
  envelope: { iv: string; data: string },
  encodedKey: string,
) {
  const raw = Uint8Array.from(atob(encodedKey), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey("raw", raw, "AES-GCM", false, [
    "decrypt",
  ]);
  const iv = Uint8Array.from(atob(envelope.iv), (c) => c.charCodeAt(0));
  const data = Uint8Array.from(atob(envelope.data), (c) => c.charCodeAt(0));
  return new TextDecoder().decode(
    await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, data),
  );
}
