import { Link } from "react-router-dom";
import type { EventRecord } from "../services/events";
import { Purchase } from "../features/bookings/Purchase";
import { money } from "../utils/format";
import { useState, useMemo, useCallback } from "react";
import { initial, filters, SearchBar } from "../features/events/Search";
import { Card } from "../features/events/Card";
import { Results } from "../components/Results";
import { Notice } from "../components/UI";
import { upcomingEvents, searchEvents } from "../services/events";
import { useList } from "../hooks/useList";
export default function Explore() {
  const [selected, select] = useState<EventRecord>();
  const [feedback, show] = useState<{ message: string; error: boolean }>();
  const [form, setForm] = useState(initial);
  const { params, error } = useMemo(() => filters(form), [form]);
  const filtered = Object.keys(params).length > 0;
  const load = useCallback(
    () =>
      error
        ? Promise.resolve([])
        : filtered
          ? searchEvents(params)
          : upcomingEvents(),
    [error, filtered, params],
  );
  const list = useList(load, filtered ? 300 : 0);
  return (
    <>
      {selected && (
        <Purchase
          event={selected}
          close={() => select(undefined)}
          success={(booking) => {
            select(undefined);
            list.refresh();
            show({
              message: "Booking confirmed · " + money(booking.totalPricePaise),
              error: false,
            });
          }}
          conflict={(message) => {
            select(undefined);
            list.refresh();
            show({ message, error: true });
          }}
        />
      )}
      <SearchBar form={form} change={setForm} />
      <div className="my-6 flex items-center justify-between gap-3">
        <h2>
          Upcoming events{" "}
          <span className="sub text-base">
            {!error &&
              !list.loading &&
              !list.error &&
              "(" + list.items.length + ")"}
          </span>
        </h2>
        {form !== initial && (
          <button className="link text-sm" onClick={() => setForm(initial)}>
            Clear filters
          </button>
        )}
      </div>
      {feedback && (
        <div className="mb-4">
          <Notice error={feedback.error}>
            {feedback.message}{" "}
            {!feedback.error && (
              <Link className="link ml-2" to="/my-bookings">
                View my bookings
              </Link>
            )}
          </Notice>
        </div>
      )}
      {error ? (
        <Notice error>{error}</Notice>
      ) : (
        <Results
          list={list}
          empty={filtered ? "No matching events" : "No upcoming events"}
          action={
            <p className="sub">
              {filtered
                ? "Try a different date or clear your filters."
                : "Check back soon for new listings."}
            </p>
          }
        >
          <div className="cards">
            {list.items.map((event) => (
              <Card
                book={() => {
                  show(undefined);
                  select(event);
                }}
                key={event.id}
                event={event}
              />
            ))}
          </div>
        </Results>
      )}
    </>
  );
}
import "../features/events/explore.css";
