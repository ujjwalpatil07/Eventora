import { useRef, useState } from "react";
import { ApiError } from "../services/api";
export function message(cause: unknown) {
  return cause instanceof ApiError
    ? cause.message
    : "Something went wrong. Please try again.";
}
export function useAction() {
  const locked = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function run(
    work: () => Promise<void>,
    onFailure?: (cause: unknown) => void,
  ) {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    setError("");
    try {
      await work();
    } catch (cause) {
      setError(message(cause));
      onFailure?.(cause);
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }
  return { busy, error, run };
}
