import { ArrowRight, UserRound, Mail } from "lucide-react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useState, type FormEvent } from "react";
import { Brand, Input, Button, Notice } from "../components/UI";
import { Festival } from "../components/Festival";
import { Password } from "../features/auth/Password";
import { useAuth } from "../context/AuthContext";
import { useAction } from "../hooks/useAction";
export default function AuthPage({ signup = false }: { signup?: boolean }) {
  const { login, register, user } = useAuth();
  const { state } = useLocation();
  const navigate = useNavigate();
  const { busy, error, run } = useAction();
  const [invalid, setInvalid] = useState("");
  const from = ["/events", "/admin/events", "/my-bookings"].includes(
    state?.from,
  )
    ? state.from
    : "/events";
  if (user) return <Navigate replace to={from} />;
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const value = (key: string) => String(data.get(key) ?? "");
    const email = value("email").trim(),
      name = value("name").trim(),
      password = value("password");
    if (signup && !name) return setInvalid("Please enter your name.");
    if (signup && password !== value("confirm"))
      return setInvalid("Passwords must match.");
    if (password.length < 8 || new TextEncoder().encode(password).length > 72)
      return setInvalid(
        "Use at least 8 characters and at most 72 bytes for your password.",
      );
    setInvalid("");
    void run(async () => {
      if (!signup) return login({ email, password });
      await register({ name, email, password });
      navigate("/login", { replace: true, state: { from, created: true } });
    });
  }
  return (
    <main className="auth">
      <section className="poster">
        <Brand />
        <div className="poster-copy">
          <p>
            Find your next
            <br />
            <em>live experience.</em>
          </p>
        </div>
        <Festival />
      </section>
      <div className="auth-pane">
        <div className="w-full max-w-[408px]">
          <h1>{signup ? "Create your account" : "Welcome back"}</h1>
          <p className="sub mt-2">
            {signup
              ? "Join Eventora to discover events and book tickets."
              : "Log in to discover events and manage your tickets."}
          </p>
          <form key={String(signup)} className="form mt-8" onSubmit={submit}>
            {state?.created && !signup && (
              <Notice>Account created. Log in to continue.</Notice>
            )}
            {signup && (
              <Input
                label="Name"
                icon={UserRound}
                name="name"
                placeholder="Your full name"
                required
                maxLength={100}
                autoComplete="name"
              />
            )}
            <Input
              label="Email"
              icon={Mail}
              name="email"
              type="email"
              placeholder="you@example.com"
              required
              maxLength={254}
              autoComplete="email"
            />
            <Password signup={signup} />
            {signup && <Password signup confirm />}
            {(invalid || error) && <Notice error>{invalid || error}</Notice>}
            <Button className="mt-1" busy={busy}>
              {signup ? "Create account" : "Log in"}
              <ArrowRight />
            </Button>
          </form>
          <p className="sub mt-7 text-center text-sm">
            {signup ? "Already have an account?" : "New to Eventora?"}{" "}
            <Link
              className="link"
              state={{ from }}
              to={signup ? "/login" : "/register"}
            >
              {signup ? "Log in" : "Create account"}
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
