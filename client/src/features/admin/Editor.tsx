import { useState, type FormEvent } from "react";
import { Input, Button, Notice } from "../../components/UI";
import { Modal } from "../../components/Modal";
import {
  createEvent,
  updateEvent,
  type EventRecord,
} from "../../services/events";
import { names } from "../events/Visual";
import { useAction } from "../../hooks/useAction";
import { paise } from "../../utils/format";
import type { Actions } from "../../types/management";

function local(iso: string) {
  const date = new Date(iso);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}
export function Editor({
  event,
  close,
  done,
}: Actions & { event?: EventRecord }) {
  const { run, error, busy } = useAction();
  const [issue, report] = useState("");
  const original = event ? local(event.dateTime) : "";
  function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const get = (name: string) => String(form.get(name) ?? "").trim();
    const eventCode = get("eventCode").toUpperCase(),
      name = get("name"),
      venue = get("venue");
    const category = names.find((c) => c === get("category"));
    const price = paise(get("price"));
    const seats = Number(get("seats"));
    const start = get("dateTime");
    const unchanged = event && start === original;
    if (!category || !venue || !name || !/^[A-Z0-9-]{1,32}$/.test(eventCode))
      return report(
        "Complete every field. Use letters, digits or hyphens for the event code.",
      );
    if (!unchanged && !(Date.parse(start) > Date.now()))
      return report("Choose a future start time.");
    if (!Number.isSafeInteger(price))
      return report("Enter a valid price with up to two decimal places.");
    if (!event && (!/^\d+$/.test(get("seats")) || !Number.isSafeInteger(seats)))
      return report("Enter a nonnegative whole number of seats.");
    // Preserve seconds and milliseconds on an unrelated edit.
    const details = {
      eventCode,
      name,
      venue,
      category,
      ticketPricePaise: price,
      dateTime: unchanged ? event.dateTime : new Date(start).toISOString(),
    };
    report("");
    void run(async () => {
      if (event) await updateEvent(event.id, details);
      else await createEvent({ ...details, availableSeats: seats });
      done(event ? "Event updated." : "Event created.");
    });
  }
  return (
    <Modal
      title={event ? "Edit event" : "Create event"}
      busy={busy}
      close={close}
    >
      <form className="form" onSubmit={save}>
        <Input
          label="Event name"
          required
          name="name"
          maxLength={150}
          defaultValue={event?.name}
        />
        <div className="pair">
          <Input
            label="Event code"
            name="eventCode"
            required
            maxLength={32}
            defaultValue={event?.eventCode}
          />
          <label className="field">
            Category
            <div className="control">
              <select name="category" defaultValue={event?.category}>
                {names.map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </div>
          </label>
        </div>
        <Input
          label="Venue"
          name="venue"
          maxLength={150}
          required
          defaultValue={event?.venue}
        />
        <Input
          label="Date and time"
          type="datetime-local"
          name="dateTime"
          required
          defaultValue={original}
        />
        <div className={event ? "" : "pair"}>
          <Input
            label="Ticket price (₹)"
            name="price"
            required
            inputMode="decimal"
            placeholder="0.00"
            defaultValue={
              event
                ? Math.floor(event.ticketPricePaise / 100) +
                  "." +
                  String(event.ticketPricePaise % 100).padStart(2, "0")
                : ""
            }
          />
          {!event && (
            <Input
              label="Available seats"
              name="seats"
              inputMode="numeric"
              required
            />
          )}
        </div>
        {(issue || error) && <Notice error>{issue || error}</Notice>}
        <Button busy={busy}>Save event</Button>
      </form>
    </Modal>
  );
}
