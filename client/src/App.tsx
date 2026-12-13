import Manage from "./pages/Manage";
import History from "./pages/History";
import Explore from "./pages/Explore";
import {
  Navigate,
  Route,
  Routes,
  Link,
  Outlet,
  NavLink,
} from "react-router-dom";
import { Compass, Ticket, LogOut, Settings2, UserRound } from "lucide-react";
import { AdminRoute, ProtectedRoute } from "./components/AuthRoutes";
import { Brand } from "./components/UI";
import { useAuth } from "./context/AuthContext";
import AuthPage from "./pages/AuthPage";

function Layout() {
  const { user, logout } = useAuth();
  return (
    <>
      <header className="top">
        <div className="wrap bar">
          <Link to="/events">
            <Brand />
          </Link>
          <nav>
            <NavLink to="/events">
              <Compass />
              Explore Events
            </NavLink>
            <NavLink to="/my-bookings">
              <Ticket />
              My Bookings
            </NavLink>
            {user?.role === "ADMIN" && (
              <NavLink to="/admin/events">
                <Settings2 />
                Manage Events
              </NavLink>
            )}
          </nav>
          <div className="flex items-center gap-3">
            <span className="account" title={user?.id}>
              <UserRound />
              {user?.role === "ADMIN" ? "Admin" : "Member"} ·{" "}
              {user?.id.slice(-4)}
            </span>
            <button
              aria-label="Log out"
              title="Log out"
              className="icon"
              onClick={logout}
            >
              <LogOut />
            </button>
          </div>
        </div>
      </header>
      <main className="wrap py-7 sm:py-10">
        <Outlet />
      </main>
    </>
  );
}
export default function App() {
  const { user } = useAuth();
  return (
    <Routes>
      <Route
        path="/"
        element={<Navigate replace to={user ? "/events" : "/login"} />}
      />
      <Route path="/login" element={<AuthPage />} />
      <Route path="/register" element={<AuthPage signup />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<Layout />}>
          <Route path="/events" element={<Explore />} />
          <Route path="/my-bookings" element={<History />} />
          <Route element={<AdminRoute />}>
            <Route path="/admin/events" element={<Manage />} />
          </Route>
        </Route>
      </Route>
      <Route
        path="*"
        element={
          <main className="grid min-h-svh place-content-center gap-6 text-center">
            <Brand />
            <h1>Page not found</h1>
            <Link className="btn" to="/">
              Back to Eventora
            </Link>
          </main>
        }
      />
    </Routes>
  );
}
