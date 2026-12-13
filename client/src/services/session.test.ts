import { AxiosError, AxiosHeaders, type AxiosAdapter } from "axios";
import { afterEach, it, expect } from "vitest";
import { api } from "./api";

const key = "eventora.session";
const sub = "123456789012345678901234";
function store(exp = Math.floor(Date.now() / 1000) + 600) {
  const token =
    [
      { alg: "HS256", typ: "JWT" },
      { sub, exp },
    ]
      .map((part) => btoa(JSON.stringify(part)).replace(/=/g, ""))
      .join(".") + ".signature";
  sessionStorage.setItem(key, JSON.stringify({ token, role: "USER" }));
  return token;
}
afterEach(() => sessionStorage.clear());
const echo: AxiosAdapter = async (config) => ({
  data: config.headers.Authorization,
  status: 200,
  statusText: "OK",
  headers: {},
  config,
});
it("attaches a Bearer token only to requests for our protected API", async () => {
  const token = store();
  expect((await api.get("/private", { adapter: echo })).data).toBe(
    "Bearer " + token,
  );
  for (const path of [
    "/auth/login",
    "/auth/register",
    "https://other.test/data",
    "//other.test/data",
  ]) {
    expect((await api.get(path, { adapter: echo })).data).toBeUndefined();
  }
  expect(
    (await api.get("/probe", { adapter: echo, baseURL: "https://other.test" }))
      .data,
  ).toBeUndefined();
});
it.each(["expired", "corrupt", "invalid token"])(
  "discards a %s session before sending",
  async (kind) => {
    if (kind === "expired") store(1);
    else
      sessionStorage.setItem(
        key,
        kind === "corrupt"
          ? "{"
          : JSON.stringify({ token: "bad", role: "USER" }),
      );
    expect((await api.get("/private", { adapter: echo })).data).toBeUndefined();
    expect(sessionStorage.getItem(key)).toBeNull();
  },
);
it.each([401, 403])(
  "handles status %i without logging out on a permissions denial",
  async (status) => {
    store();
    await expect(
      api.get("/private", {
        adapter: async (config) => {
          throw new AxiosError("failure", "ERR_BAD_REQUEST", config, null, {
            config,
            status,
            statusText: "failure",
            headers: new AxiosHeaders(),
            data: {},
          });
        },
      }),
    ).rejects.toMatchObject({ status });
    expect(sessionStorage.getItem(key) === null).toBe(status === 401);
  },
);
