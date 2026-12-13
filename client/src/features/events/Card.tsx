import { CalendarDays, MapPin, Armchair, Ticket } from "lucide-react";
import { Button } from "../../components/UI";
import { useStarted } from "../../hooks/useList";
import type { EventRecord } from "../../services/events";
import { money, dateTime } from "../../utils/format";
import { Visual } from "./Visual";
export function EventInfo({ event }: { event: EventRecord }) {
  return (
    <div className="info">
      <p>
        <CalendarDays />
        {dateTime(event.dateTime)}
      </p>
      <p>
        <MapPin />
        {event.venue}
      </p>
    </div>
  );
}
export function Card({
  event,
  book,
}: {
  event: EventRecord;
  book: () => void;
}) {
  const started = useStarted(event.dateTime);
  const closed = started ? "Started" : !event.availableSeats ? "Sold out" : "";
  return (
    <article className="panel event-card">
      <Visual category={event.category} />
      <div className="p-5 grid gap-3">
        <div className="flex items-center justify-between gap-2 text-xs font-semibold sub">
          <span className="break-all">{event.eventCode}</span>
          <span className={"badge " + (closed ? "off" : "")}>
            <Armchair />
            {closed || event.availableSeats + " seats left"}
          </span>
        </div>
        <h3>{event.name}</h3>
        <EventInfo event={event} />
      </div>
      <div className="card-footer">
        <strong>{money(event.ticketPricePaise)}</strong>
        <Button
          onClick={book}
          disabled={!!closed}
          aria-label={"Book " + event.name}
        >
          <Ticket />
          Book
        </Button>
      </div>
    </article>
  );
}
