import {
  Ticket,
  LoaderCircle,
  CircleAlert,
  CheckCircle2,
  type LucideIcon,
} from "lucide-react";
import { useId, type ComponentProps, type ReactNode } from "react";
export function Brand() {
  return (
    <span className="brand">
      <span>
        <Ticket strokeWidth={2.3} />
      </span>
      Eventora
    </span>
  );
}
export function Button({
  busy,
  children,
  disabled,
  className = "",
  ...props
}: ComponentProps<"button"> & { busy?: boolean }) {
  return (
    <button
      {...props}
      className={"btn " + className}
      disabled={busy || disabled}
    >
      {busy ? (
        <>
          <LoaderCircle className="animate-spin" />
          Please wait…
        </>
      ) : (
        children
      )}
    </button>
  );
}
export function Input({
  label,
  icon: Icon,
  end,
  ...props
}: ComponentProps<"input"> & {
  label: string;
  icon?: LucideIcon;
  end?: ReactNode;
}) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="control">
        {Icon && <Icon />}
        <input id={id} {...props} />
        {end}
      </div>
    </div>
  );
}
export function Notice({
  error,
  children,
}: {
  error?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className={error ? "notice problem" : "notice"}
      role={error ? "alert" : "status"}
    >
      {error ? <CircleAlert /> : <CheckCircle2 />}
      <div>{children}</div>
    </div>
  );
}
