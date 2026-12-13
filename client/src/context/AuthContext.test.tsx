import { act, render, renderHook, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { AxiosError, AxiosHeaders } from "axios";
import { it, afterEach, expect, vi } from "vitest";
import { api } from "../services/api";
import { sessionKey } from "../services/session";
import { AuthProvider, useAuth } from "./AuthContext";
import { ProtectedRoute, AdminRoute } from "../components/AuthRoutes";

const credentials = { email: "ana@example.test", password: "demo password" };
const profile = {
  id: "0123456789abcdef01234567",
  name: "Ana",
  email: credentials.email,
  role: "USER",
};
const adapter = api.defaults.adapter;
afterEach(() => {
  sessionStorage.clear();
  api.defaults.adapter = adapter;
  vi.useRealTimers();
});

function makeSession(role = "USER", seconds = 600) {
  const exp = Math.floor(Date.now() / 1000) + seconds;
  const encoded = [
    { alg: "HS256", typ: "JWT" },
    { sub: profile.id, exp },
  ]
    .map((p) => btoa(JSON.stringify(p)).replace(/=/g, ""))
    .join(".");
  return {
    token: encoded + ".signature",
    user: { ...profile, role },
    expiresAt: new Date(exp * 1000).toISOString(),
  };
}
function restore(role = "USER", seconds = 600) {
  const { token } = makeSession(role, seconds);
  sessionStorage.setItem(sessionKey, JSON.stringify({ token, role }));
}
const mount = () => renderHook(() => useAuth(), { wrapper: AuthProvider });

it("registers without creating a session, signs in, restores and logs out", async () => {
  const session = makeSession();
  const calls: unknown[] = [];
  api.defaults.adapter = async (config) => {
    calls.push([config.method, config.url, JSON.parse(config.data)]);
    return {
      status: 200,
      statusText: "OK",
      headers: {},
      config,
      data: { data: config.url === "/auth/register" ? profile : session },
    };
  };
  const first = mount();
  const signup = { ...credentials, name: "Ana" };
  await act(async () => {
    expect(await first.result.current.register(signup)).toEqual(profile);
  });
  expect(first.result.current.user).toBeNull();
  await act(async () => {
    await first.result.current.login(credentials);
  });
  expect(calls).toEqual([
    ["post", "/auth/register", signup],
    ["post", "/auth/login", credentials],
  ]);
  expect(first.result.current.user).toEqual({ id: profile.id, role: "USER" });
  expect(JSON.parse(sessionStorage.getItem(sessionKey)!)).toEqual({
    token: session.token,
    role: "USER",
  });
  first.unmount();
  const second = mount();
  expect(second.result.current.user).toEqual({ id: profile.id, role: "USER" });
  act(() => second.result.current.logout());
  expect(second.result.current.user).toBeNull();
  expect(sessionStorage.getItem(sessionKey)).toBeNull();
});

it("clears mounted authentication when the server rejects the session", async () => {
  restore();
  const { result } = mount();
  await act(async () => {
    await expect(
      api.get("/private", {
        adapter: async (config) => {
          throw new AxiosError("failure", "ERR_BAD_REQUEST", config, null, {
            config,
            status: 401,
            statusText: "Unauthorized",
            headers: new AxiosHeaders(),
            data: {},
          });
        },
      }),
    ).rejects.toMatchObject({ status: 401 });
  });
  expect(result.current.user).toBeNull();
});

it("expires an idle session without waiting for a request", () => {
  vi.useFakeTimers();
  restore("USER", 5);
  const { result } = mount();
  expect(result.current.user).not.toBeNull();
  act(() => vi.advanceTimersByTime(5100));
  expect(result.current.user).toBeNull();
  expect(sessionStorage.getItem(sessionKey)).toBeNull();
});

it.each([
  ["guest", "/private", "Login"],
  ["guest", "/admin", "Login"],
  ["USER", "/admin", "Home"],
  ["USER", "/private", "Private"],
  ["ADMIN", "/admin", "Admin"],
])("routes %s at %s to %s", (role, path, label) => {
  if (role !== "guest") restore(role);
  render(
    <AuthProvider>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/" element={<p>Home</p>} />
          <Route path="/login" element={<p>Login</p>} />
          <Route element={<ProtectedRoute />}>
            <Route path="/private" element={<p>Private</p>} />
          </Route>
          <Route element={<AdminRoute />}>
            <Route path="/admin" element={<p>Admin</p>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthProvider>,
  );
  expect(screen.getByText(label)).toBeVisible();
});
