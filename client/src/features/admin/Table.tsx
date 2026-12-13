import { Pencil, Trash2, Armchair } from "lucide-react";
import type { Action } from "../../types/management";
import type { EventRecord } from "../../services/events";
import { useStarted } from "../../hooks/useList";
import { dateTime, money } from "../../utils/format";
type Props = { open: (action: Action) => void };
function Row({ event, open }: Props & { event: EventRecord }) {
  const started = useStarted(event.dateTime);
  const status = started
    ? "Started"
    : event.availableSeats
      ? "Upcoming"
      : "Sold out";
  return (
    <tr>
      <td>
        <strong>{event.name}</strong>
        <p>
          {event.eventCode} · {event.category}
        </p>
      </td>
      <td>
        {dateTime(event.dateTime)}
        <p>{event.venue}</p>
      </td>
      <td data-label="Price">{money(event.ticketPricePaise)}</td>
      <td data-label="Available seats">{event.availableSeats}</td>
      <td>
        <span className={status === "Upcoming" ? "badge" : "badge off"}>
          {status}
        </span>
      </td>
      <td>
        <div className="flex gap-1">
          <button
            className="icon"
            title="Edit"
            aria-label={"Edit " + event.name}
            onClick={() => open({ kind: "edit", event })}
          >
            <Pencil />
          </button>
          <button
            className="icon"
            title="Add seats"
            aria-label={"Add seats to " + event.name}
            onClick={() => open({ kind: "seats", event })}
          >
            <Armchair />
          </button>
          <button
            className="icon remove"
            title="Delete"
            aria-label={"Delete " + event.name}
            onClick={() => open({ kind: "delete", event })}
          >
            <Trash2 />
          </button>
        </div>
      </td>
    </tr>
  );
}
export function Table({ events, open }: Props & { events: EventRecord[] }) {
  return (
    <div className="management">
      <table aria-label="Events">
        <thead>
          <tr>
            {[
              "Event",
              "When and where",
              "Price",
              "Seats",
              "Status",
              "Actions",
            ].map((title) => (
              <th key={title}>{title}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {events.map((event) => (
            <Row key={event.id} event={event} open={open} />
          ))}
        </tbody>
      </table>
    </div>
  );
}
