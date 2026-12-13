import { useState } from "react";
import { LayoutGrid, Search, SlidersHorizontal } from "lucide-react";
import { Input } from "../../components/UI";
import { Festival } from "../../components/Festival";
import { categories, names } from "./Visual";
import type { EventFilters } from "../../services/events";
import { paise } from "../../utils/format";

export const initial = {
  name: "",
  venue: "",
  from: "",
  to: "",
  min: "",
  max: "",
  category: "",
};
type SearchForm = typeof initial;
export function filters(form: SearchForm) {
  const params: EventFilters = {};
  if (form.name.trim()) params.name = form.name.trim();
  if (form.venue.trim()) params.venue = form.venue.trim();
  params.category = names.find((c) => c === form.category);
  if (!params.category) delete params.category;
  if (form.from) params.from = new Date(form.from + "T00:00").toISOString();
  if (form.to) params.to = new Date(form.to + "T23:59:59.999").toISOString();
  if (form.min) params.minPricePaise = paise(form.min);
  if (form.max) params.maxPricePaise = paise(form.max);
  let error = "";
  if (Number.isNaN(params.minPricePaise) || Number.isNaN(params.maxPricePaise))
    error = "Use a nonnegative price with up to two decimal places.";
  else if ((params.minPricePaise ?? 0) > (params.maxPricePaise ?? Infinity))
    error = "Minimum price must not exceed maximum price.";
  else if (form.from && form.to && form.from > form.to)
    error = "Choose an end date on or after the start date.";
  return { params, error };
}
export function SearchBar({
  form,
  change,
}: {
  form: SearchForm;
  change: (f: SearchForm) => void;
}) {
  const [open, setOpen] = useState(false);
  function bind(key: keyof SearchForm) {
    return {
      value: form[key],
      onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
        change({ ...form, [key]: e.target.value }),
    };
  }
  const count = [form.min, form.max, form.from, form.to, form.venue].filter(
    Boolean,
  ).length;
  return (
    <>
      <section className="hero">
        <Festival />
        <div className="hero-content">
          <h1>Explore Events</h1>
          <p>Find your next gig, game or gathering.</p>
          <div className="control">
            <Search />
            <input
              type="search"
              aria-label="Search events"
              placeholder="Search events by name"
              maxLength={150}
              {...bind("name")}
            />
          </div>
        </div>
      </section>
      <div className="chips">
        <button
          aria-pressed={!form.category}
          onClick={() => change({ ...form, category: "" })}
        >
          <LayoutGrid />
          All
        </button>
        {names.map((category) => {
          const Icon = categories[category];
          return (
            <button
              key={category}
              aria-pressed={category === form.category}
              onClick={() => change({ ...form, category })}
            >
              <Icon />
              {category}
            </button>
          );
        })}
        <button
          className="sm:ml-auto"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          <SlidersHorizontal />
          Filters {count || ""}
        </button>
      </div>
      {open && (
        <div className="panel grid grid-cols-2 gap-4 p-5 lg:grid-cols-5">
          <Input
            label="Venue"
            placeholder="Any venue"
            maxLength={150}
            {...bind("venue")}
          />
          <Input label="From date" type="date" {...bind("from")} />
          <Input label="To date" type="date" {...bind("to")} />
          <Input
            label="Min price (₹)"
            inputMode="decimal"
            placeholder="0"
            {...bind("min")}
          />
          <Input
            label="Max price (₹)"
            inputMode="decimal"
            placeholder="Any"
            {...bind("max")}
          />
        </div>
      )}
    </>
  );
}
