import { useState } from "react";
import { Link } from "react-router-dom";
import { Results } from "../components/Results";
import { Confirm } from "../components/Confirm";
import { Notice } from "../components/UI";
import { Pass } from "../features/bookings/Pass";
import { useList, useStarted } from "../hooks/useList";
import { useAction, message } from "../hooks/useAction";
import {
  myBookings,
  cancelBooking,
  type HistoryItem,
} from "../services/bookings";
function Cancellation({
  item,
  close,
  finish,
}: {
  item: HistoryItem;
  close: () => void;
  finish: (error?: string) => void;
}) {
  const { busy, run } = useAction();
  const started = useStarted(item.event.dateTime);
  return (
    <Confirm
      title="Cancel booking?"
      busy={busy}
      close={close}
      disabled={started}
      label="Confirm cancellation"
      confirm={() =>
        run(
          async () => {
            await cancelBooking(item.id);
            finish();
          },
          (cause) => finish(message(cause)),
        )
      }
    >
      <p>
        {started ? (
          "This event has started."
        ) : (
          <>
            This releases all {item.tickets} tickets for{" "}
            <strong>{item.event.name}</strong>. You can’t undo this
            cancellation.
          </>
        )}
      </p>
    </Confirm>
  );
}
export default function History() {
  const list = useList(myBookings);
  const [selected, select] = useState<HistoryItem>();
  const [feedback, show] = useState<{ error?: string }>();
  return (
    <div className="grid gap-6">
      <h1>My Bookings</h1>
      {feedback && (
        <Notice error={!!feedback.error}>
          {feedback.error ||
            "Booking cancelled. Your seats have been released."}
        </Notice>
      )}
      {selected && (
        <Cancellation
          item={selected}
          close={() => select(undefined)}
          finish={(error) => {
            select(undefined);
            show({ error });
            list.refresh();
          }}
        />
      )}
      <Results
        list={list}
        empty="No bookings yet"
        action={
          <Link className="btn" to="/events">
            Find an event
          </Link>
        }
      >
        {list.items.map((item) => (
          <Pass
            key={item.id}
            item={item}
            cancel={() => {
              show(undefined);
              select(item);
            }}
          />
        ))}
      </Results>
    </div>
  );
}
