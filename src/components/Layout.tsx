import { useState, type ReactNode } from "react";
import { Link, NavLink, Outlet } from "react-router";
import { CarFront, Menu, X } from "lucide-react";
import { BRAND, TAGLINE } from "../lib/config";
import { useAuth } from "../lib/auth";
import { supabaseConfigured } from "../lib/supabase";
import { useSettings } from "../lib/settings";

const YEAR = new Date().getFullYear();

const links = [
  { to: "/buy", label: "Cars for sale" },
  { to: "/hire", label: "Cars for hire" },
  { to: "/sourcing", label: "Car sourcing" },
];

export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2 font-extrabold tracking-tight">
      <span className="grid size-8 place-items-center rounded-lg bg-ink text-brand-400"><CarFront className="size-5" /></span>
      <span className="text-lg">{BRAND}</span>
    </Link>
  );
}

export function Layout() {
  const { session, isAdmin, signOut } = useAuth();
  const { settings } = useSettings();
  const [open, setOpen] = useState(false);

  const navCls = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-3 py-2 text-sm font-medium ${isActive ? "bg-slate-100 text-ink" : "text-slate-600 hover:text-ink"}`;

  const account = session ? (
    <>
      {isAdmin && <NavLink to="/admin" className={navCls} onClick={() => setOpen(false)}>Admin</NavLink>}
      <NavLink to="/account" className={navCls} onClick={() => setOpen(false)}>My account</NavLink>
      <button type="button" onClick={() => { setOpen(false); void signOut(); }} className="rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-600 hover:text-ink">
        Sign out
      </button>
    </>
  ) : (
    <NavLink to="/signin" className={navCls} onClick={() => setOpen(false)}>Sign in</NavLink>
  );

  return (
    <div className="flex min-h-screen flex-col">
      {!supabaseConfigured && (
        <div className="bg-red-600 px-4 py-2 text-center text-sm text-white">
          The database isn't connected yet: add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY (see README).
        </div>
      )}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
          <Logo />
          <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
            {links.map((l) => <NavLink key={l.to} to={l.to} className={navCls}>{l.label}</NavLink>)}
            <span className="mx-2 h-6 w-px bg-slate-200" />
            {account}
          </nav>
          <button type="button" className="rounded-lg p-2 md:hidden" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} onClick={() => setOpen(!open)}>
            {open ? <X className="size-6" /> : <Menu className="size-6" />}
          </button>
        </div>
        {open && (
          <nav className="flex flex-col gap-1 border-t border-slate-200 px-4 py-3 md:hidden" aria-label="Main">
            {links.map((l) => <NavLink key={l.to} to={l.to} className={navCls} onClick={() => setOpen(false)}>{l.label}</NavLink>)}
            <hr className="my-2 border-slate-200" />
            {account}
          </nav>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 py-10 text-sm text-slate-600 sm:grid-cols-3">
          <div>
            <Logo />
            <p className="mt-3">{TAGLINE}</p>
          </div>
          <div className="flex flex-col gap-2">
            {links.map((l) => <Link key={l.to} to={l.to} className="hover:text-ink">{l.label}</Link>)}
          </div>
          <div className="flex flex-col gap-2">
            {settings.contact_email && <a href={`mailto:${settings.contact_email}`} className="hover:text-ink">{settings.contact_email}</a>}
            {settings.contact_phone && <a href={`tel:${settings.contact_phone.replace(/\s/g, "")}`} className="hover:text-ink">{settings.contact_phone}</a>}
            <span>© {YEAR} {BRAND}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export function Container({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto max-w-6xl px-4 py-8 sm:py-10 ${className}`}>{children}</div>;
}
