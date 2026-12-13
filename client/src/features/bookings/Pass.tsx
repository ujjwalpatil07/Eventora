import { useStarted } from "../../hooks/useList";
import { Button } from "../../components/UI";
import { EventInfo } from "../events/Card";
import { Visual } from "../events/Visual";
import { dateTime, money } from "../../utils/format";
import type { HistoryItem } from "../../services/bookings";
export function Pass({
  item,
  cancel,
}: {
  item: HistoryItem;
  cancel: () => void;
}) {
  const { event, status } = item;
  const started = useStarted(event.dateTime);
  const confirmed = status === "confirmed";
  return (
    <article className="panel pass">
      <Visual category={event.category} />
      <div className="grid gap-3 p-5">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <h3>{event.name}</h3>
          <span className={confirmed ? "badge" : "badge off"}>
            {confirmed ? "Confirmed" : "Cancelled"}
          </span>
        </div>
        <EventInfo event={event} />
        <p className="text-sm sub">
          Booked {dateTime(item.bookedAt)}
          <br />
          Reference <span className="font-mono break-all">{item.id}</span>
        </p>
      </div>
      <div className="stub">
        <dl className="grid gap-2">
          <div>
            <dt>Tickets</dt>
            <dd>{item.tickets}</dd>
          </div>
          <div>
            <dt>Unit price</dt>
            <dd>{money(item.unitPricePaise)}</dd>
          </div>
          <div className="font-bold">
            <dt>Total</dt>
            <dd>{money(item.totalPricePaise)}</dd>
          </div>
        </dl>
        {confirmed && !started && (
          <Button className="secondary" onClick={cancel}>
            Cancel booking
          </Button>
        )}
      </div>
    </article>
  );
}
