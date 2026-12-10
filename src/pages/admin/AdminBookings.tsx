import { useState } from "react";
import { Link } from "react-router";
import { Mail, Phone } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { unwrap, useAsync } from "../../lib/useAsync";
import type { BookingStatus, Car, HireBooking } from "../../lib/types";
import { carTitle, date, hireDays, money, toPence, toPounds } from "../../lib/format";
import { Badge, Button, Card, Empty, ErrorBox, Input, PageHeader, Select, Spinner } from "../../components/ui";

type Row = HireBooking & { cars: Pick<Car, "id" | "year" | "make" | "model" | "variant"> | null };

const tone: Record<BookingStatus, "yellow" | "green" | "red" | "slate"> = { requested: "yellow", confirmed: "green", declined: "red", cancelled: "slate" };

export default function AdminBookings() {
  const [filter, setFilter] = useState<"upcoming" | "requested" | "all">("upcoming");
  const list = useAsync(async () => {
    let q = supabase.from("hire_bookings").select("*, cars(id, year, make, model, variant)").order("start_date");
    if (filter === "requested") q = q.eq("status", "requested");
    if (filter === "upcoming") q = q.gte("end_date", new Date().toISOString().slice(0, 10)).in("status", ["requested", "confirmed"]);
    return unwrap(await q) as Row[];
  }, [filter]);

  return (
    <>
      <PageHeader title="Hire bookings" intro="Confirm or decline requests. Two confirmed bookings for the same car can't overlap."
        actions={<Select value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)} className="w-44" aria-label="Show">
          <option value="upcoming">Upcoming</option><option value="requested">Awaiting reply</option><option value="all">All</option></Select>} />
      {list.loading ? <Spinner /> : list.error ? <ErrorBox>{list.error}</ErrorBox> : (list.data ?? []).length === 0 ? (
        <Empty title="No bookings" />
      ) : (
        <div className="space-y-3">{list.data!.map((b) => <BookingCard key={b.id} b={b} onSaved={(nb) => list.setData(list.data!.map((x) => (x.id === nb.id ? { ...x, ...nb } : x)))} />)}</div>
      )}
    </>
  );
}

function BookingCard({ b, onSaved }: { b: Row; onSaved: (b: Partial<Row> & { id: string }) => void }) {
  const [quote, setQuote] = useState(toPounds(b.quote_pence));
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const days = hireDays(b.start_date, b.end_date);

  async function save(status: BookingStatus) {
    setBusy(status); setError(null);
    const patch = { status, quote_pence: toPence(quote) };
    const { error } = await supabase.from("hire_bookings").update(patch).eq("id", b.id);
    setBusy(null);
    if (error) setError(error.message.includes("hire_no_double_booking") ? "Those dates overlap another confirmed booking for this car." : error.message);
    else onSaved({ id: b.id, ...patch });
  }

  return (
    <Card className={`p-4 ${b.status === "requested" ? "border-brand-400" : ""}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-semibold">
            {date(b.start_date)} – {date(b.end_date)} <span className="font-normal text-slate-500">({days} {days === 1 ? "day" : "days"})</span>
          </p>
          <p className="text-sm">{b.cars ? <Link to={`/admin/cars/${b.cars.id}`} className="hover:underline">{carTitle(b.cars)}</Link> : "car removed"}</p>
          <p className="mt-1 text-sm text-slate-600">{b.name}</p>
          <p className="flex flex-wrap gap-x-4 text-sm text-slate-600">
            <a href={`mailto:${b.email}`} className="inline-flex items-center gap-1 hover:underline"><Mail className="size-3.5" />{b.email}</a>
            {b.phone && <a href={`tel:${b.phone.replace(/\s/g, "")}`} className="inline-flex items-center gap-1 hover:underline"><Phone className="size-3.5" />{b.phone}</a>}
          </p>
        </div>
        <Badge tone={tone[b.status]}>{b.status[0].toUpperCase() + b.status.slice(1)}</Badge>
      </div>
      {b.message && <p className="mt-3 whitespace-pre-line text-sm">{b.message}</p>}
      <div className="mt-4 flex flex-wrap items-end gap-2">
        <label className="text-sm">
          <span className="mb-1 block text-slate-600">Price £ {b.quote_pence != null && <span className="text-xs">(estimate was {money(b.quote_pence)})</span>}</span>
          <Input inputMode="decimal" value={quote} onChange={(e) => setQuote(e.target.value)} className="w-32" />
        </label>
        {b.status !== "confirmed" && <Button busy={busy === "confirmed"} onClick={() => save("confirmed")}>Confirm</Button>}
        {b.status === "requested" && <Button variant="outline" busy={busy === "declined"} onClick={() => save("declined")}>Decline</Button>}
        {b.status === "confirmed" && <Button variant="outline" busy={busy === "cancelled"} onClick={() => save("cancelled")}>Cancel booking</Button>}
        {b.status === "confirmed" && <Button variant="ghost" busy={busy === "confirmed"} onClick={() => save("confirmed")}>Update price</Button>}
      </div>
      {error && <div className="mt-3"><ErrorBox>{error}</ErrorBox></div>}
    </Card>
  );
}
