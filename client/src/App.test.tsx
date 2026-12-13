import { screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { visit, session, button, fail, field } from "./test/app";
it("returns to the protected destination after login and signs out", async () => {
  const { user, calls } = visit(
    "/my-bookings",
    (c) => (c.url === "/auth/login" ? session() : []),
    null,
  );
  await user.type(field("Email"), "ana@example.org");
  await user.type(field("Password"), "very safe");
  await user.click(button("Show password"));
  expect(field("Password")).toHaveAttribute("type", "text");
  await user.click(button("Log in"));
  expect(
    await screen.findByRole("heading", { name: "My Bookings" }),
  ).toBeVisible();
  expect(JSON.parse(calls.mock.calls[0]![0].data)).toEqual({
    email: "ana@example.org",
    password: "very safe",
  });
  await user.click(button("Log out"));
  expect(await screen.findByLabelText("Email")).toBeVisible();
});
it("shows login errors", async () => {
  const { user } = visit(
    "/",
    () => fail("Incorrect credentials", "INVALID_CREDENTIALS", 401),
    null,
  );
  await user.type(field("Email"), "ana@example.org");
  await user.type(field("Password"), "password");
  await user.click(button("Log in"));
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Incorrect credentials",
  );
});
it("checks matching passwords and registers without logging in", async () => {
  const { user, calls } = visit("/register", () => session().user, null);
  await user.type(field("Name"), "Ana");
  await user.type(field("Email"), "ana@example.org");
  await user.type(field("Password"), "password");
  await user.type(field("Confirm password"), "pass");
  await user.click(button("Create account"));
  expect(screen.getByRole("alert")).toHaveTextContent(/match/i);
  expect(calls).not.toHaveBeenCalled();
  await user.type(field("Confirm password"), "word");
  await user.click(button("Create account"));
  expect(await screen.findByText(/account created/i)).toBeVisible();
  expect(button("Log in")).toBeEnabled();
  expect(JSON.parse(calls.mock.calls[0]![0].data)).toEqual({
    email: "ana@example.org",
    name: "Ana",
    password: "password",
  });
});
it.each(["USER", "ADMIN"] as const)("protects management for %s", (role) => {
  visit("/admin/events", undefined, role);
  expect(screen.getByRole("link", { name: "Explore Events" })).toBeVisible();
  expect(!!screen.queryByRole("link", { name: "Manage Events" })).toBe(
    role === "ADMIN",
  );
  expect(
    screen.getByRole("heading", {
      name: role === "ADMIN" ? "Manage Events" : "Explore Events",
    }),
  ).toBeVisible();
});
