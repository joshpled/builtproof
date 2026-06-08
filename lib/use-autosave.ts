import { useEffect, useRef, useState } from "react";

export type SaveStatus = "idle" | "unsaved" | "saving" | "saved" | "error";

/**
 * Debounced autosave. Call `schedule()` from change handlers; the latest payload
 * (read via `getPayload` at fire time) is sent after `delay` ms of quiet. In-flight
 * saves are coalesced, and a pending change is flushed when the tab is hidden/closed.
 *
 * Written for the React Compiler lint rules: refs are only mutated inside effects
 * and event-time callbacks, never during render, and there is no manual useCallback.
 */
export function useAutosave<T>(
  getPayload: () => T,
  save: (payload: T) => Promise<unknown>,
  opts?: { delay?: number; enabled?: boolean }
) {
  const delay = opts?.delay ?? 800;
  const enabled = opts?.enabled ?? true;
  const [status, setStatus] = useState<SaveStatus>("idle");

  const getRef = useRef(getPayload);
  const saveRef = useRef(save);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inFlight = useRef(false);
  const queued = useRef(false);

  // Keep latest closures without touching refs during render.
  useEffect(() => {
    getRef.current = getPayload;
    saveRef.current = save;
  });

  async function run() {
    if (inFlight.current) {
      queued.current = true; // coalesce: re-run once the current save finishes
      return;
    }
    inFlight.current = true;
    setStatus("saving");
    try {
      const res = (await saveRef.current(getRef.current())) as
        | { error?: string }
        | undefined;
      setStatus(res && res.error ? "error" : "saved");
    } catch {
      setStatus("error");
    } finally {
      inFlight.current = false;
      if (queued.current) {
        queued.current = false;
        void run();
      }
    }
  }

  function schedule() {
    if (!enabled) return;
    setStatus("unsaved");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      timer.current = null;
      void run();
    }, delay);
  }

  function saveNow() {
    if (!enabled) return;
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
    void run();
  }

  // Flush a pending change when the tab is hidden or the page is being unloaded.
  useEffect(() => {
    if (!enabled) return;
    function flush() {
      if (timer.current) {
        clearTimeout(timer.current);
        timer.current = null;
        void run();
      }
    }
    document.addEventListener("visibilitychange", flush);
    window.addEventListener("pagehide", flush);
    return () => {
      document.removeEventListener("visibilitychange", flush);
      window.removeEventListener("pagehide", flush);
      if (timer.current) clearTimeout(timer.current);
    };
    // run/flush read refs only; re-subscribing is gated on `enabled`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled]);

  return { status, schedule, saveNow };
}
