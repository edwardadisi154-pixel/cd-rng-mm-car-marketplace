import { useState, type ReactNode } from "react";
import { Link, NavLink, Outlet } from "react-router";
import { Menu, X } from "lucide-react";
import { BRAND, TAGLINE } from "../lib/config";
import { useAuth } from "../lib/auth";
import { supabaseConfigured } from "../lib/supabase";
import { useSettings } from "../lib/settings";

const YEAR = new Date().getFullYear();

const links = [
  { to: "/buy", label: "Buy" },
  { to: "/hire", label: "Hire" },
  { to: "/sourcing", label: "Sourcing" },
];

export function Logo() {
  return (
    <Link to="/" className="group flex items-center gap-2.5" aria-label={`${BRAND} home`}>
      <span className="relative grid size-9 -skew-x-12 place-items-center rounded-md bg-accent transition group-hover:glow">
        <span className="headline skew-x-12 text-xl text-white">{BRAND[0]}</span>
      </span>
      <span className="headline text-2xl tracking-tight">
        {BRAND}<span className="text-accent">.</span>
      </span>
    </Link>
  );
}

export function Layout() {
  const { session, isAdmin, signOut } = useAuth();
  const { settings } = useSettings();
  const [open, setOpen] = useState(false);

  const navCls = ({ isActive }: { isActive: boolean }) =>
    `relative px-3 py-2 text-sm font-bold uppercase tracking-wider transition ${isActive ? "text-accent" : "text-muted hover:text-fg"}`;

  const account = session ? (
    <>
      {isAdmin && <NavLink to="/admin" className={navCls} onClick={() => setOpen(false)}>Admin</NavLink>}
      <NavLink to="/account" className={navCls} onClick={() => setOpen(false)}>Account</NavLink>
      <button type="button" onClick={() => { setOpen(false); void signOut(); }} className="px-3 py-2 text-left text-sm font-bold uppercase tracking-wider text-muted hover:text-fg">
        Sign out
      </button>
    </>
  ) : (
    <Link to="/signin" onClick={() => setOpen(false)}
      className="rounded-lg border border-line-strong px-4 py-2 text-sm font-bold uppercase tracking-wider transition hover:border-accent hover:text-accent">
      Sign in
    </Link>
  );

  return (
    <div className="flex min-h-screen flex-col">
      {!supabaseConfigured && (
        <div className="bg-red-600 px-4 py-2 text-center text-sm text-white">
          The database isn't connected yet: add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY (see README).
        </div>
      )}
      <header className="sticky top-0 z-30 border-b border-white/5 bg-bg/75 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <Logo />
          <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
            {links.map((l) => <NavLink key={l.to} to={l.to} className={navCls}>{l.label}</NavLink>)}
            <span className="mx-3 h-5 w-px bg-line-strong" />
            {account}
          </nav>
          <button type="button" className="rounded-lg p-2 md:hidden" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} onClick={() => setOpen(!open)}>
            {open ? <X className="size-6" /> : <Menu className="size-6" />}
          </button>
        </div>
        {open && (
          <nav className="flex flex-col gap-1 border-t border-line px-4 py-4 md:hidden" aria-label="Main">
            {links.map((l) => <NavLink key={l.to} to={l.to} className={navCls} onClick={() => setOpen(false)}>{l.label}</NavLink>)}
            <hr className="my-2 border-line" />
            {account}
          </nav>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="relative overflow-hidden border-t border-line bg-surface">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 text-sm text-muted sm:grid-cols-3 sm:px-6">
          <div>
            <Logo />
            <p className="mt-4 max-w-xs">{TAGLINE}</p>
          </div>
          <div className="flex flex-col gap-2">
            <p className="mb-1 text-xs font-bold uppercase tracking-[0.2em] text-dim">Explore</p>
            <Link to="/buy" className="hover:text-accent">Cars for sale</Link>
            <Link to="/hire" className="hover:text-accent">Cars for hire</Link>
            <Link to="/sourcing" className="hover:text-accent">Car sourcing</Link>
          </div>
          <div className="flex flex-col gap-2">
            <p className="mb-1 text-xs font-bold uppercase tracking-[0.2em] text-dim">Contact</p>
            {settings.contact_email && <a href={`mailto:${settings.contact_email}`} className="hover:text-accent">{settings.contact_email}</a>}
            {settings.contact_phone && <a href={`tel:${settings.contact_phone.replace(/\s/g, "")}`} className="hover:text-accent">{settings.contact_phone}</a>}
            <span className="text-dim">© {YEAR} {BRAND}</span>
          </div>
        </div>
        <p aria-hidden className="headline pointer-events-none -mb-[3vw] select-none text-center text-[15vw] leading-none text-white/[0.03]">{BRAND}</p>
      </footer>
    </div>
  );
}

export function Container({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 ${className}`}>{children}</div>;
}
