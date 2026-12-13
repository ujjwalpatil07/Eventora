import { useState, useMemo, useCallback } from "react";
import { initial, filters, SearchBar } from "../features/events/Search";
import { Card } from "../features/events/Card";
import { Results } from "../components/Results";
import { Notice } from "../components/UI";
import { upcomingEvents, searchEvents } from "../services/events";
import { useList } from "../hooks/useList";
export default function Explore() {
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
              <Card key={event.id} event={event} />
            ))}
          </div>
        </Results>
      )}
    </>
  );
}
import "../features/events/explore.css";
