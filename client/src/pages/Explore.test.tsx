import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { expect, it } from "vitest";
import { button, field, visit, fail } from "../test/app";
import { event } from "../test/event";
it("loads upcoming events and disables sold out and started shows", async () => {
  const { calls } = visit("/events", () => [
    event,
    { ...event, id: "b", availableSeats: 0, name: "Full" },
    {
      ...event,
      id: "c",
      dateTime: event.createdAt.replace("2026", "2000"),
      name: "Over",
    },
  ]);
  expect(screen.getByRole("status")).toHaveTextContent(/loading/i);
  expect(await screen.findByText(event.name)).toBeVisible();
  expect(calls.mock.calls[0]![0].url).toBe("/events");
  for (const text of ["City Hall", "MJ-1", "₹125.50", "Sold out", "Started"])
    expect(screen.getAllByText(text)).toHaveLength(
      ["Sold out", "Started"].includes(text) ? 1 : 3,
    );
  expect(button("Book Moonlit Jazz")).toBeEnabled();
  expect(button("Book Full")).toBeDisabled();
  expect(button("Book Over")).toBeDisabled();
});
it("converts inclusive local calendar dates and exact rupees and clears filters", async () => {
  const { user, calls } = visit("/events");
  expect(await screen.findByText(/no upcoming events/i)).toBeVisible();
  await user.type(field("Search events"), "Jazz");
  await user.click(button("Concert"));
  await user.click(button(/Filters/));
  await user.type(field("Venue"), "Hall");
  fireEvent.change(field("From date"), { target: { value: "2098-12-01" } });
  fireEvent.change(field("To date"), { target: { value: "2099-01-02" } });
  await user.type(field("Min price (₹)"), "1.15");
  await user.type(field("Max price (₹)"), "200");
  await waitFor(() =>
    expect(calls.mock.calls.at(-1)![0]).toMatchObject({
      url: "/events/search",
      params: {
        name: "Jazz",
        category: "Concert",
        venue: "Hall",
        from: new Date("2098-12-01T00:00").toISOString(),
        to: new Date("2099-01-02T23:59:59.999").toISOString(),
        minPricePaise: 115,
        maxPricePaise: 20000,
      },
    }),
  );
  await user.click(button("Clear filters"));
  await waitFor(() => expect(calls.mock.calls.at(-1)![0].url).toBe("/events"));
});
it("ignores the old request after changing category", async () => {
  let finish!: (result: unknown) => void;
  const slow = new Promise((resolve) => {
    finish = resolve;
  });
  const { user } = visit("/events", (c) => (c.params ? [event] : slow));
  await user.click(button("Concert"));
  await screen.findByText(event.name);
  await act(async () => {
    finish([]);
  });
  await waitFor(() => expect(screen.getByText(event.name)).toBeVisible());
});
it("offers recovery on API failure", async () => {
  const { user, calls } = visit("/events", () => fail("Try later"));
  expect(await screen.findByRole("alert")).toHaveTextContent("Try later");
  calls.mockReturnValue([event]);
  await user.click(button("Retry"));
  expect(await screen.findByText(event.name)).toBeVisible();
});
