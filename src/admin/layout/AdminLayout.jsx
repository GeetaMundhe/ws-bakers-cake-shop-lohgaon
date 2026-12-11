import { useState, useEffect } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { Cake, LogOut, Menu, X } from "lucide-react";
import { useAuth } from "../AuthContext";
import { NAV } from "./nav";

export default function AdminLayout() {
  const { admin, logout } = useAuth();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [pathname]);

  const current = NAV.find((n) => pathname.startsWith(`/admin/${n.to}`));
  const initial = (admin.name || "A").charAt(0).toUpperCase();

  return (
    <div className="adm adm-shell">
      <aside className={`adm-side ${open ? "open" : ""}`}>
        <div className="adm-brand"><Cake size={22} /> WS Bakers <small>Admin</small></div>
        <nav>
          {NAV.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={`/admin/${to}`} className={({ isActive }) => `adm-link ${isActive ? "active" : ""}`}>
              <Icon size={18} /> {label}
            </NavLink>
          ))}
          <button className="adm-link adm-logout" onClick={logout}>
            <LogOut size={18} /> Logout
          </button>
        </nav>
      </aside>
      {open && <div className="adm-backdrop" onClick={() => setOpen(false)} />}

      <div className="adm-main">
        <header className="adm-top">
          <button className="adm-burger" onClick={() => setOpen(!open)} aria-label="Menu">
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
          <h1>{current?.label || "Admin"}</h1>
          <div className="adm-user">
            <div className="adm-avatar">{initial}</div>
            <div><b>{admin.name}</b><span>{admin.email}</span></div>
          </div>
        </header>
        <main className="adm-content"><Outlet /></main>
      </div>
    </div>
  );
}