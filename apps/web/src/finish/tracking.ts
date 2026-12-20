export type Receipt = {
  id: string;
  at: number;
  operation: string;
  route: string;
  destination: "local" | "personal-provider" | "cloud" | "device";
  status: "started" | "completed" | "failed" | "cancelled";
  characters: number;
  provider?: string;
  storage: string;
};
export function emitReceipt(
  input: Omit<Receipt, "id" | "at" | "route"> & { id?: string },
) {
  const value: Receipt = {
    id: input.id || crypto.randomUUID(),
    at: Date.now(),
    route: location.pathname,
    operation: input.operation.slice(0, 80),
    destination: input.destination,
    status: input.status,
    characters: Math.max(0, input.characters),
    provider: ["groq", "openrouter", "gemini"].includes(input.provider || "")
      ? input.provider
      : undefined,
    storage: input.storage.slice(0, 150),
  };
  window.dispatchEvent(new CustomEvent("aurora-receipt", { detail: value }));
  return value.id;
}
export function emitResult(source: string, output: string, operation: string) {
  window.dispatchEvent(
    new CustomEvent("aurora-result", {
      detail: {
        source: source.slice(0, 200000),
        output: output.slice(0, 200000),
        operation: operation.slice(0, 80),
        at: Date.now(),
      },
    }),
  );
}
