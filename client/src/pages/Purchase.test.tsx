import { screen, waitFor, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { button, field, visit, fail } from "../test/app";
import { event } from "../test/event";
it("keeps quantities in bounds and submits a single purchase while pending", async () => {
  let finish!: (result: unknown) => void;
  const pending = new Promise((resolve) => {
    finish = resolve;
  });
  const { user, calls } = visit("/events", (c) =>
    c.method === "post" ? pending : [event],
  );
  await user.click(
    await screen.findByRole("button", { name: "Book Moonlit Jazz" }),
  );
  const dialog = within(screen.getByRole("dialog", { name: "Book tickets" }));
  const submit = button("Confirm booking");
  const count = field("Tickets");
  for (const value of ["0", "4", "1.5", "-1"]) {
    await user.clear(count);
    await user.type(count, value);
    expect(submit).toBeDisabled();
  }
  await user.clear(count);
  await user.type(count, "1");
  await user.click(button("Increase quantity"));
  expect(dialog.getByText("₹251")).toBeVisible();
  await user.dblClick(submit);
  expect(submit).toBeDisabled();
  const writes = calls.mock.calls.filter(([c]) => c.method === "post");
  expect(writes).toHaveLength(1);
  expect(writes[0]![0].url).toBe("/events/" + event.id + "/book");
  expect(JSON.parse(writes[0]![0].data)).toEqual({ tickets: 2 });
  finish({ tickets: 2, totalPricePaise: 25100 });
  expect(await screen.findByText(/booking confirmed/i)).toBeVisible();
  expect(
    screen.getByRole("link", { name: "View my bookings" }),
  ).toHaveAttribute("href", "/my-bookings");
  await waitFor(() => expect(calls).toHaveBeenCalledTimes(3));
});
it("closes with Escape and refreshes availability after a conflict", async () => {
  let seats = 3;
  const { user } = visit("/events", (c) => {
    if (c.method === "post") {
      seats = 0;
      return fail("Not enough seats available", "INSUFFICIENT_SEATS");
    }
    return [{ ...event, availableSeats: seats }];
  });
  const open = await screen.findByRole("button", { name: "Book Moonlit Jazz" });
  await user.click(open);
  await user.keyboard("{Escape}");
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(open).toHaveFocus();
  await user.click(open);
  await user.click(button("Confirm booking"));
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Not enough seats",
  );
  expect(await screen.findByText("Sold out")).toBeVisible();
});
