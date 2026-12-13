import { fireEvent, screen, waitFor } from "@testing-library/react";
import { expect, it } from "vitest";
import { button, field, visit, fail } from "../test/app";
import { event } from "../test/event";

async function manage(result: unknown = event) {
  const app = visit(
    "/admin/events",
    (c) => (c.method === "get" ? [event] : result),
    "ADMIN",
  );
  expect(await screen.findByText(event.name)).toBeVisible();
  expect(app.calls.mock.calls[0]![0].url).toBe("/events/admin");
  return app;
}
it("creates with local time and integer paise then reloads the list", async () => {
  const { user, calls } = await manage();
  await user.click(button("Create event"));
  await user.type(field("Event code"), "jam-2");
  await user.type(field("Event name"), "Indie night");
  await user.type(field("Venue"), "Arena");
  await user.selectOptions(field("Category"), "Theatre");
  fireEvent.change(field("Date and time"), {
    target: { value: "2099-02-02T19:30" },
  });
  await user.type(field("Ticket price (₹)"), "1.15");
  await user.type(field("Available seats"), "42");
  await user.click(button("Save event"));
  await waitFor(() => expect(calls).toHaveBeenCalledTimes(3));
  const request = calls.mock.calls[1]![0];
  expect(request).toMatchObject({ method: "post", url: "/events" });
  expect(JSON.parse(request.data)).toEqual({
    eventCode: "JAM-2",
    name: "Indie night",
    venue: "Arena",
    category: "Theatre",
    dateTime: new Date("2099-02-02T19:30").toISOString(),
    ticketPricePaise: 115,
    availableSeats: 42,
  });
});
it("edits without stock and reports duplicate codes", async () => {
  const { user, calls } = await manage(
    fail("Event code is already in use", "EVENT_CODE_TAKEN"),
  );
  await user.click(button("Edit Moonlit Jazz"));
  expect(screen.queryByLabelText("Available seats")).toBeNull();
  expect(field("Ticket price (₹)")).toHaveValue("125.50");
  await user.type(field("Event name"), " live");
  await user.click(button("Save event"));
  expect(await screen.findByRole("alert")).toHaveTextContent(/already in use/);
  const request = calls.mock.calls[1]![0];
  expect(request).toMatchObject({ method: "put", url: "/events/" + event.id });
  expect(JSON.parse(request.data)).toEqual({
    eventCode: event.eventCode,
    name: event.name + " live",
    venue: event.venue,
    category: event.category,
    dateTime: event.dateTime,
    ticketPricePaise: 12550,
  });
});
it("confirms deletion and explains locked events", async () => {
  const { user, calls } = await manage(
    fail("Confirmed bookings prevent this change", "EVENT_LOCKED"),
  );
  await user.click(button("Delete Moonlit Jazz"));
  expect(screen.getByRole("dialog")).toHaveTextContent(/discovery/i);
  expect(calls).toHaveBeenCalledTimes(1);
  await user.click(button("Confirm deletion"));
  expect(await screen.findByRole("alert")).toHaveTextContent(
    /Confirmed bookings/,
  );
  expect(calls.mock.calls[1]![0]).toMatchObject({
    method: "delete",
    url: "/events/" + event.id,
  });
});
it("adds only positive whole seat increments", async () => {
  const { user, calls } = await manage();
  await user.click(button("Add seats to Moonlit Jazz"));
  for (const value of ["0", "1.5", "-1", "9007199254740992"]) {
    await user.clear(field("Additional seats"));
    await user.type(field("Additional seats"), value);
    expect(button("Add seats")).toBeDisabled();
  }
  await user.clear(field("Additional seats"));
  await user.type(field("Additional seats"), "5");
  await user.click(button("Add seats"));
  await waitFor(() => expect(calls).toHaveBeenCalledTimes(3));
  const req = calls.mock.calls[1]![0];
  expect(req.url).toBe("/events/" + event.id + "/add-seats");
  expect(JSON.parse(req.data)).toEqual({ seats: 5 });
});
