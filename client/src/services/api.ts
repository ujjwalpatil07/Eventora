import { clearSession, readSession } from "./session";
import axios from "axios";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  timeout: 10000,
});

export class ApiError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status?: number,
  ) {
    super(message);
  }
}

api.interceptors.request.use((config) => {
  const path = config.url ?? "";
  if (
    config.baseURL === api.defaults.baseURL &&
    /^\/(?!\/|auth\/)/.test(path) &&
    !path.includes("\\")
  ) {
    const session = readSession();
    if (session) config.headers.set("Authorization", "Bearer " + session.token);
  }
  return config;
});

api.interceptors.response.use(undefined, (cause: unknown) => {
  const response = axios.isAxiosError<{
    error?: { code?: unknown; message?: unknown };
  }>(cause)
    ? cause.response
    : undefined;
  if (!response)
    throw new ApiError(
      "NETWORK_ERROR",
      "Unable to reach Eventora. Please try again.",
    );

  if (response.status === 401) {
    const session = readSession();
    if (
      session &&
      response.config.headers.Authorization === "Bearer " + session.token
    )
      clearSession();
  }
  const details = response.data?.error;
  if (
    typeof details?.code === "string" &&
    typeof details.message === "string"
  ) {
    throw new ApiError(details.code, details.message, response.status);
  }
  throw new ApiError(
    "REQUEST_FAILED",
    "Request failed. Please try again.",
    response.status,
  );
});
