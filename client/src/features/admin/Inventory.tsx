import { useState } from "react";
import { Confirm } from "../../components/Confirm";
import { Modal } from "../../components/Modal";
import { Notice, Button, Input } from "../../components/UI";
import { useAction } from "../../hooks/useAction";
import { deleteEvent, addSeats, type EventRecord } from "../../services/events";
import type { Actions } from "../../types/management";
type Props = Actions & { event: EventRecord };
export function Removal({ event, done, close }: Props) {
  const { busy, error, run } = useAction();
  return (
    <Confirm
      title="Delete event?"
      label="Confirm deletion"
      busy={busy}
      close={close}
      error={error}
      confirm={() =>
        run(async () => {
          await deleteEvent(event.id);
          done("Event removed from discovery.");
        })
      }
    >
      <p>
        Remove <strong>{event.name}</strong> from discovery? Existing booking
        history will remain. Events with confirmed bookings cannot be deleted.
      </p>
    </Confirm>
  );
}
export function Seats({ event, done, close }: Props) {
  const { busy, error, run } = useAction();
  const [value, set] = useState("");
  const seats = Number(value);
  const valid =
    /^\d+$/.test(value) &&
    seats > 0 &&
    Number.isSafeInteger(seats + event.availableSeats);
  return (
    <Modal title="Add seats" busy={busy} close={close}>
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault();
          if (valid)
            void run(async () => {
              await addSeats(event.id, seats);
              done("Availability updated.");
            });
        }}
      >
        <div className="summary">
          <h3>{event.name}</h3>
          <p>{event.availableSeats} seats available</p>
        </div>
        <Input
          label="Additional seats"
          value={value}
          inputMode="numeric"
          onChange={(e) => set(e.target.value)}
        />
        {value && !valid ? (
          <Notice error>Enter a positive whole number within capacity.</Notice>
        ) : (
          error && <Notice error>{error}</Notice>
        )}
        <Button disabled={!valid} busy={busy}>
          Add seats
        </Button>
      </form>
    </Modal>
  );
}
