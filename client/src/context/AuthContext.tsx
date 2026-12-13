import {
  createContext,
  useContext,
  useEffect,
  useState,
  type PropsWithChildren,
} from "react";
import * as auth from "../services/auth";
import {
  clearSession,
  readSession,
  sessionEnded,
  sessionKey,
} from "../services/session";

interface AuthState {
  user: Pick<auth.User, "id" | "role"> | null;
  login: (credentials: auth.Credentials) => Promise<void>;
  register: typeof auth.register;
  logout: () => void;
}
export const AuthContext = createContext<AuthState | null>(null);
export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth requires an AuthProvider");
  return value;
}

export function AuthProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState(readSession);

  useEffect(() => {
    const reset = () => setSession(null);
    window.addEventListener(sessionEnded, reset);
    return () => window.removeEventListener(sessionEnded, reset);
  }, []);

  useEffect(() => {
    if (!session) return;
    let timer: number;
    function checkExpiry() {
      const remaining = session!.expiresAt - Date.now();
      if (remaining <= 0) clearSession();
      else
        timer = window.setTimeout(checkExpiry, Math.min(remaining, 2147483647));
    }
    checkExpiry();
    return () => window.clearTimeout(timer);
  }, [session]);

  async function login(credentials: auth.Credentials) {
    const { token, user } = await auth.login(credentials);
    sessionStorage.setItem(
      sessionKey,
      JSON.stringify({ token, role: user.role }),
    );
    const next = readSession();
    setSession(next);
    if (!next) throw new Error("Invalid or expired session");
  }

  return (
    <AuthContext.Provider
      value={{
        user: session?.user ?? null,
        login,
        register: auth.register,
        logout: clearSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
