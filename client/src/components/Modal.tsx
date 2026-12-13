import { useEffect, useRef, useId, type ReactNode } from "react";
import { X } from "lucide-react";
export interface DialogProps {
  close: () => void;
  busy?: boolean;
}
export function Modal({
  title,
  busy,
  close,
  children,
}: DialogProps & { title: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const el = ref.current!;
    const previous = document.activeElement;
    // The native modal traps focus and makes the page beneath it inert.
    if (el.showModal) el.showModal();
    else el.setAttribute("open", "");
    (el.querySelector("input") ?? el.querySelector("button"))?.focus();
    return () => {
      el.close?.();
      if (previous instanceof HTMLElement) previous.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      aria-modal="true"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          if (!busy) close();
        }
      }}
    >
      <div className="flex items-center justify-between gap-3 mb-5">
        <h2 id={id}>{title}</h2>
        <button
          className="icon"
          disabled={busy}
          onClick={close}
          aria-label="Close"
        >
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}
