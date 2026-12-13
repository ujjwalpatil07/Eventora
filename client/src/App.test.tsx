import { render, screen } from "@testing-library/react";
import { it, expect } from "vitest";
import App from "./App";

it("introduces Eventora and makes clear ticket booking is coming soon", () => {
  render(<App />);
  expect(
    screen.getByRole("heading", { name: "Eventora", level: 1 }),
  ).toBeVisible();
  expect(screen.getByText(/coming soon/i)).toBeVisible();
  expect(screen.getByText(/book tickets/i)).toBeVisible();
});
