import { CalendarX2, RotateCw } from "lucide-react";
import type { ReactNode } from "react";
import { Button, Notice } from "./UI";
interface Props<T> {
  list: { loading: boolean; items: T[]; error: string; refresh: () => void };
  empty: string;
  children: ReactNode;
  action?: ReactNode;
}
export function Results<T>({ list, empty, children, action }: Props<T>) {
  if (list.loading)
    return (
      <div className="cards" role="status">
        <span className="sr-only">Loading…</span>
        {[1, 2, 3].map((i) => (
          <div key={i} className="skeleton motion-safe:animate-pulse" />
        ))}
      </div>
    );
  if (list.error)
    return (
      <div className="grid gap-4">
        <Notice error>{list.error}</Notice>
        <Button className="secondary justify-self-start" onClick={list.refresh}>
          <RotateCw />
          Retry
        </Button>
      </div>
    );
  if (!list.items.length)
    return (
      <section className="empty panel">
        <CalendarX2 />
        <h2>{empty}</h2>
        {action}
      </section>
    );
  return children;
}
