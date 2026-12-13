import { Modal, type DialogProps } from "./Modal";
import { Button, Notice } from "./UI";
import type { ReactNode } from "react";
interface Props extends DialogProps {
  title: string;
  children: ReactNode;
  confirm: () => void;
  label: string;
  error?: string;
  disabled?: boolean;
}
export function Confirm({
  title,
  children,
  confirm,
  label,
  error,
  busy,
  close,
  disabled,
}: Props) {
  return (
    <Modal title={title} busy={busy} close={close}>
      <div className="grid gap-5">
        {children}
        {error && <Notice error>{error}</Notice>}
        <div className="flex flex-wrap justify-end gap-3">
          <Button className="secondary" disabled={busy} onClick={close}>
            Go back
          </Button>
          <Button
            className="danger"
            busy={busy}
            disabled={disabled}
            onClick={confirm}
          >
            {label}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
