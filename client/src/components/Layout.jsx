import { useEffect, useState } from "react";
import { NavLink, Outlet, Link, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  FileText,
  Pill,
  CalendarClock,
  PhoneCall,
  Bell,
  ShieldCheck,
  LogOut,
  Menu,
  MessageSquare,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import api from "../api";
import { Avatar } from "./ui";

export const Logo = ({ light }) => (
  <Link to="/" className={`logo ${light ? "light" : ""}`}>
    <svg width="28" height="28" viewBox="0 0 32 32" aria-hidden="true">
      <path
        d="M16 2 4 6.5V15c0 7.2 5 12.6 12 15 7-2.4 12-7.8 12-15V6.5z"
        fill="#14b8a6"
      />
      <path d="M14 9h4v5h5v4h-5v5h-4v-5H9v-4h5z" fill="#0c2b2e" />
    </svg>
    <span>MediVault</span>
  </Link>
);

const NAV = [
  { to: "/app", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/app/family", label: "Family", icon: Users },
  { to: "/app/records", label: "Records", icon: FileText },
  { to: "/app/medicines", label: "Medicines", icon: Pill },
  { to: "/app/appointments", label: "Appointments", icon: CalendarClock },
  { to: "/app/emergency", label: "Emergency", icon: PhoneCall },
];
const ADMIN_NAV = [
  { to: "/app/admin", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/app/admin/users", label: "Users", icon: Users },
  { to: "/app/admin/uploads", label: "Uploads", icon: FileText },
  { to: "/app/admin/messages", label: "Messages", icon: MessageSquare },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    const load = () =>
      api
        .get("/notifications/unread-count")
        .then((r) => setUnread(r.data.count))
        .catch(() => {});
    load();
    const t = setInterval(load, 30000);
    window.addEventListener("mv:notif", load);
    return () => {
      clearInterval(t);
      window.removeEventListener("mv:notif", load);
    };
  }, []);

  const items = user.role === "admin" ? ADMIN_NAV : NAV;

  return (
    <div className="shell">
      <aside className={`sidebar ${open ? "open" : ""}`}>
        <Logo light />
        <nav onClick={() => setOpen(false)}>
          {items.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className="nav-item">
              <Icon size={19} /> {label}
            </NavLink>
          ))}
        </nav>
        <div className="side-foot">
          <div className="me">
            <Avatar name={user.name} size={36} />
            <div>
              <strong>{user.name}</strong>
              <span>
                {user.role === "admin" ? "Administrator" : "Family head"}
              </span>
            </div>
          </div>
          <button
            className="nav-item"
            onClick={() => {
              logout();
              nav("/");
            }}
          >
            <LogOut size={19} /> Log out
          </button>
        </div>
      </aside>
      {open && <div className="scrim" onClick={() => setOpen(false)} />}
      <div className="main">
        <header className="topbar">
          <button
            className="icon-btn menu-btn"
            onClick={() => setOpen(true)}
            aria-label="Open menu"
          >
            <Menu size={20} />
          </button>
          <div className="spacer" />
          {user.role !== "admin" && (
            <Link
              to="/app/notifications"
              className="icon-btn bell"
              aria-label="Notifications"
            >
              <Bell size={20} />
              {unread > 0 && <b>{unread > 9 ? "9+" : unread}</b>}
            </Link>
          )}
        </header>
        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
