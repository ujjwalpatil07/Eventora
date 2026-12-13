import { screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { button, visit, fail } from "../test/app";
import { event } from "../test/event";
const item = {
  id: "b".repeat(24),
  eventId: event.id,
  event,
  userId: "c".repeat(24),
  tickets: 2,
  unitPricePaise: 10000,
  totalPricePaise: 20000,
  status: "confirmed",
  bookedAt: event.createdAt,
  cancelledAt: null,
};
it("retains cancelled and past records at their original price and limits cancellation", async () => {
  visit("/my-bookings", () => [
    item,
    {
      ...item,
      id: "old",
      event: { ...event, name: "Earlier", dateTime: "2000-01-01T00:00:00Z" },
    },
    {
      ...item,
      id: "removed",
      status: "cancelled",
      cancelledAt: event.createdAt,
      event: { ...event, name: "Deleted", deletedAt: event.createdAt },
    },
  ]);
  expect(await screen.findByText("Deleted")).toBeVisible();
  expect(screen.getByText("Earlier")).toBeVisible();
  expect(screen.getByText("Cancelled")).toBeVisible();
  expect(screen.getAllByText("Confirmed")).toHaveLength(2);
  expect(screen.getAllByText("₹100")).toHaveLength(3);
  expect(screen.getAllByText("₹200")).toHaveLength(3);
  expect(screen.queryByText("₹125.50")).toBeNull();
  expect(button("Cancel booking")).toBeEnabled();
});
it("requires confirmation and refreshes after a bodyless cancellation", async () => {
  let cancelled = false;
  const { user, calls } = visit("/my-bookings", (c) => {
    if (c.method === "post") {
      cancelled = true;
      return { ...item, status: "cancelled" };
    }
    return [cancelled ? { ...item, status: "cancelled" } : item];
  });
  await user.click(
    await screen.findByRole("button", { name: "Cancel booking" }),
  );
  expect(calls).toHaveBeenCalledTimes(1);
  await user.click(button("Confirm cancellation"));
  expect(await screen.findByText("Cancelled")).toBeVisible();
  expect(calls.mock.calls.map(([c]) => [c.url, c.data])).toEqual([
    ["/bookings/me", undefined],
    ["/bookings/" + item.id + "/cancel", undefined],
    ["/bookings/me", undefined],
  ]);
  expect(screen.queryByRole("button", { name: "Cancel booking" })).toBeNull();
});
it("explains cancellation conflicts and refreshes stale history", async () => {
  const { user, calls } = visit("/my-bookings", (c) =>
    c.method === "post"
      ? fail("Event already started", "EVENT_STARTED")
      : [item],
  );
  await user.click(
    await screen.findByRole("button", { name: "Cancel booking" }),
  );
  await user.click(button("Confirm cancellation"));
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Event already started",
  );
  expect(calls).toHaveBeenCalledTimes(3);
});
