export const sessionKey = "eventora.session";
export const sessionEnded = "eventora:session-ended";
export type Role = "USER" | "ADMIN";

export function clearSession() {
  sessionStorage.removeItem(sessionKey);
  window.dispatchEvent(new Event(sessionEnded));
}

function decode(part: string) {
  return JSON.parse(atob(part.replace(/-/g, "+").replace(/_/g, "/")));
}

// Decoding supports navigation and expiry only. The API verifies signatures and roles.
export function readSession() {
  try {
    const raw = sessionStorage.getItem(sessionKey);
    if (!raw) return null;
    const { token, role } = JSON.parse(raw);
    if (
      typeof token === "string" &&
      /^[\w-]+\.[\w-]+\.[\w-]+$/.test(token) &&
      (role === "USER" || role === "ADMIN")
    ) {
      const [header, payload] = token.split(".");
      const { sub, exp } = decode(payload!);
      if (
        decode(header!).alg === "HS256" &&
        typeof sub === "string" &&
        /^[\da-f]{24}$/i.test(sub) &&
        Number.isSafeInteger(exp) &&
        exp * 1000 > Date.now()
      ) {
        return {
          token,
          expiresAt: exp * 1000,
          user: { id: sub, role: role as Role },
        };
      }
    }
  } catch {
    // Malformed or unavailable storage is never an authenticated session.
  }
  try {
    sessionStorage.removeItem(sessionKey);
  } catch {
    /* Storage is disabled. */
  }
  return null;
}
