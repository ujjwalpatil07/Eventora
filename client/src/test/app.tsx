import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { AxiosError, type InternalAxiosRequestConfig } from "axios";
import { afterEach, vi } from "vitest";
import { api } from "../services/api";
import { sessionKey, type Role } from "../services/session";
import { AuthProvider } from "../context/AuthContext";
import App from "../App";
const original = api.defaults.adapter;
afterEach(() => {
  sessionStorage.clear();
  api.defaults.adapter = original;
});
export function session(role: Role = "USER") {
  const user = {
    id: "0".repeat(24),
    name: "Ana",
    email: "ana@example.org",
    role,
  };
  const token =
    [
      { alg: "HS256" },
      { sub: user.id, exp: Math.floor(Date.now() / 1000) + 3600 },
    ]
      .map((v) => btoa(JSON.stringify(v)).replace(/=/g, ""))
      .join(".") + ".test";
  return { token, user, role };
}
export function fail(message: string, code = "INVALID_INPUT", status = 409) {
  return { error: { code, message }, status };
}
export function visit(
  path: string,
  reply: (config: InternalAxiosRequestConfig) => unknown = () => [],
  role: Role | null = "USER",
) {
  if (role) sessionStorage.setItem(sessionKey, JSON.stringify(session(role)));
  const calls = vi.fn(reply);
  api.defaults.adapter = async (config) => {
    const data = await calls(config);
    if (data && typeof data === "object" && "error" in data && "status" in data)
      throw new AxiosError("failed", "ERR_BAD_REQUEST", config, null, {
        config,
        status: Number(data.status),
        headers: {},
        statusText: "failed",
        data,
      });
    return {
      config,
      status: 200,
      statusText: "OK",
      headers: {},
      data: { data },
    };
  };
  const user = userEvent.setup();
  render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>,
  );
  return { user, calls };
}
export const button = (name: string | RegExp) =>
  screen.getByRole("button", { name });
export const field = (label: string | RegExp) => screen.getByLabelText(label);
