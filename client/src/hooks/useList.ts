import { useState, useEffect } from "react";
import { message } from "./useAction";
export function useList<T>(load: () => Promise<T[]>, delay = 0) {
  const [version, setVersion] = useState(0);
  const [items, setItems] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    function start() {
      load()
        .then(
          (data) => {
            if (active) setItems(data);
          },
          (cause) => {
            if (active) setError(message(cause));
          },
        )
        .finally(() => {
          if (active) setLoading(false);
        });
    }
    const timer = delay ? window.setTimeout(start, delay) : undefined;
    if (!delay) start();
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [load, version, delay]);
  return { items, loading, error, refresh: () => setVersion((n) => n + 1) };
}
// Re-evaluate eligibility when an event starts while the page stays open.
export function useStarted(iso: string) {
  const start = Date.parse(iso);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    let timer: number;
    function check() {
      const time = Date.now();
      setNow(time);
      if (time < start)
        timer = window.setTimeout(check, Math.min(start - time, 2147483647));
    }
    check();
    return () => window.clearTimeout(timer);
  }, [start]);
  return start <= now;
}
