import { Minus, Plus, Ticket } from "lucide-react";
import { useState } from "react";
import { Modal } from "../../components/Modal";
import { Button, Notice } from "../../components/UI";
import { EventInfo } from "../events/Card";
import { useAction } from "../../hooks/useAction";
import { useStarted } from "../../hooks/useList";
import { bookTickets, type Booking } from "../../services/bookings";
import { ApiError } from "../../services/api";
import type { EventRecord } from "../../services/events";
import { money } from "../../utils/format";

interface Props {
  event: EventRecord;
  close: () => void;
  success: (booking: Booking) => void;
  conflict: (message: string) => void;
}
export function Purchase({ event, close, success, conflict }: Props) {
  const { error, busy, run } = useAction();
  const [value, setValue] = useState("1");
  const tickets = Number(value);
  const started = useStarted(event.dateTime);
  const total = event.ticketPricePaise * tickets;
  const valid =
    /^\d+$/.test(value) &&
    tickets > 0 &&
    tickets <= event.availableSeats &&
    Number.isSafeInteger(total);
  function submit() {
    if (!valid || started) return;
    void run(
      async () => success(await bookTickets(event.id, tickets)),
      (cause) => {
        if (
          cause instanceof ApiError &&
          (cause.status === 404 || cause.status === 409)
        )
          conflict(cause.message);
      },
    );
  }
  return (
    <Modal title="Book tickets" busy={busy} close={close}>
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <div className="summary">
          <h3>{event.name}</h3>
          <EventInfo event={event} />
          <p>
            {money(event.ticketPricePaise)} per ticket · {event.availableSeats}{" "}
            available
          </p>
        </div>
        <div className="flex justify-between items-center">
          <label className="font-semibold" htmlFor="qty">
            Tickets
          </label>
          <div className="stepper">
            <button
              className="icon"
              type="button"
              disabled={busy || !valid || tickets <= 1}
              onClick={() => setValue(String(tickets - 1))}
              aria-label="Decrease quantity"
            >
              <Minus />
            </button>
            <input
              id="qty"
              className="text-center w-16"
              inputMode="numeric"
              value={value}
              disabled={busy}
              onChange={(e) => setValue(e.target.value)}
            />
            <button
              className="icon"
              type="button"
              disabled={busy || !valid || tickets >= event.availableSeats}
              onClick={() => setValue(String(tickets + 1))}
              aria-label="Increase quantity"
            >
              <Plus />
            </button>
          </div>
        </div>
        {!valid && (
          <Notice error>
            Enter a whole number from 1 to {event.availableSeats} with a valid
            total.
          </Notice>
        )}
        {(error || started) && (
          <Notice error>{started ? "This event has started." : error}</Notice>
        )}
        <div className="total">
          <span>Total</span>
          <strong>{valid ? money(total) : "—"}</strong>
        </div>
        <Button busy={busy} disabled={!valid || started}>
          <Ticket />
          Confirm booking
        </Button>
      </form>
    </Modal>
  );
}
