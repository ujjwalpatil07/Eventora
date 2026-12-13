import { AxiosError, AxiosHeaders } from "axios";
import { it, expect } from "vitest";
import { api } from "./api";

it("keeps the server error code and message without exposing request details", async () => {
  const error = { code: "INVALID_INPUT", message: "Invalid request body" };
  const call = api.get("/probe", {
    adapter: async (config) => {
      throw new AxiosError("Bad Request", "ERR_BAD_REQUEST", config, null, {
        data: { error },
        status: 400,
        statusText: "Bad Request",
        headers: new AxiosHeaders(),
        config,
      });
    },
  });
  await expect(call).rejects.toMatchObject({ ...error, status: 400 });
  await expect(call).rejects.not.toHaveProperty("config");
});

it("provides a safe fallback when the API cannot be reached", async () => {
  const call = api.get("/probe", {
    adapter: async () => {
      throw new AxiosError("connection details", "ERR_NETWORK");
    },
  });
  await expect(call).rejects.toMatchObject({
    code: "NETWORK_ERROR",
    message: "Unable to reach Eventora. Please try again.",
  });
});
