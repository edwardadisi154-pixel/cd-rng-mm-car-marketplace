import { NavLink, Outlet } from "react-router";
import { CalendarDays, Car, Handshake, LayoutDashboard, MessageSquare, Search, Settings } from "lucide-react";

const items = [
  { to: "/admin", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/admin/cars", label: "Cars", icon: Car },
  { to: "/admin/enquiries", label: "Enquiries", icon: MessageSquare },
  { to: "/admin/bookings", label: "Hire bookings", icon: CalendarDays },
  { to: "/admin/sourcing", label: "Sourcing", icon: Search },
  { to: "/admin/guidance", label: "Guided purchase", icon: Handshake },
  { to: "/admin/settings", label: "Settings", icon: Settings },
];

export default function AdminLayout() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-6 lg:grid lg:grid-cols-[210px_1fr] lg:gap-8">
      <nav aria-label="Admin" className="-mx-4 mb-6 flex gap-1 overflow-x-auto border-b border-line px-4 pb-3 lg:mx-0 lg:mb-0 lg:flex-col lg:border-b-0 lg:px-0">
        {items.map((i) => (
          <NavLink key={i.to} to={i.to} end={i.end}
            className={({ isActive }) => `flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium ${isActive ? "bg-accent text-white font-bold" : "text-muted hover:bg-raised hover:text-fg"}`}>
            <i.icon className="size-4" />{i.label}
          </NavLink>
        ))}
      </nav>
      <div className="min-w-0"><Outlet /></div>
    </div>
  );
}
