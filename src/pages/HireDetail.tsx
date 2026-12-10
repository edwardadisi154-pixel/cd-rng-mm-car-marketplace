import { useMemo, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router";
import { ArrowLeft, CalendarX } from "lucide-react";
import { supabase } from "../lib/supabase";
import { useCar } from "../lib/useCar";
import { useAuth } from "../lib/auth";
import { unwrap, useAsync } from "../lib/useAsync";
import type { Car } from "../lib/types";
import { date, hireDays, hireEstimate, money, todayISO } from "../lib/format";
import { FeatureList, SpecTable } from "../components/CarSpecs";
import { CarShowcase } from "../components/CarShowcase";
import { Button, Card, ErrorBox, Field, Input, Notice, Spinner, Textarea } from "../components/ui";
import { Container } from "../components/Layout";
import NotFound from "./NotFound";

interface Booked { start_date: string; end_date: string }

export default function HireDetail() {
  const { id } = useParams();
  const car = useCar(id);
  const booked = useAsync(
    async () => (id ? (unwrap(await supabase.rpc("hire_booked_dates", { p_car: id })) as Booked[]) : []),
    [id],
  );

  if (car.loading) return <Spinner />;
  if (car.error) return <Container><ErrorBox>{car.error}</ErrorBox></Container>;
  const c = car.data;
  if (!c || c.listing_type !== "hire") return <NotFound what="car" />;

  return (
    <Container>
      <Link to="/hire" className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-fg">
        <ArrowLeft className="size-4" /> All hire cars
      </Link>
      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <CarShowcase car={c} />
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-dim">{c.year} · {c.make}</p>
            <h1 className="headline mt-1 text-5xl sm:text-6xl">{c.model}{c.variant && <span className="text-muted"> {c.variant}</span>}</h1>
            <p className="mt-2 flex flex-wrap gap-x-6 gap-y-1">
              <span><span className="headline text-4xl text-accent">{money(c.hire_daily_pence, true)}</span> / day</span>
              {c.hire_weekly_pence && <span><span className="headline text-4xl text-accent">{money(c.hire_weekly_pence, true)}</span> / week</span>}
            </p>
            {c.hire_deposit_pence ? <p className="mt-1 text-sm text-muted">Refundable deposit: {money(c.hire_deposit_pence, true)}</p> : null}
          </div>
          <SpecTable car={{ ...c, mileage: null }} />
          {c.description && (
            <section>
              <h2 className="headline mb-3 text-2xl">About this car</h2>
              <p className="whitespace-pre-line text-muted">{c.description}</p>
            </section>
          )}
          {c.features.length > 0 && (
            <section>
              <h2 className="headline mb-3 text-2xl">Features</h2>
              <FeatureList features={c.features} />
            </section>
          )}
        </div>
        <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          <BookingForm car={c} booked={booked.data ?? []} />
          {(booked.data ?? []).length > 0 && (
            <Card className="p-5 text-sm">
              <p className="flex items-center gap-2 font-semibold"><CalendarX className="size-4" />Already booked</p>
              <ul className="mt-2 space-y-1 text-muted">
                {booked.data!.map((b) => <li key={b.start_date}>{date(b.start_date)} – {date(b.end_date)}</li>)}
              </ul>
            </Card>
          )}
        </aside>
      </div>
    </Container>
  );
}

function overlaps(start: string, end: string, booked: Booked[]) {
  return booked.some((b) => start <= b.end_date && end >= b.start_date);
}

function BookingForm({ car, booked }: { car: Car; booked: Booked[] }) {
  const { session, profile } = useAuth();
  const today = todayISO();
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [name, setName] = useState(profile?.full_name ?? "");
  const [email, setEmail] = useState(session?.user.email ?? "");
  const [phone, setPhone] = useState(profile?.phone ?? "");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const days = start && end && end >= start ? hireDays(start, end) : 0;
  const estimate = useMemo(() => hireEstimate(car, days), [car, days]);
  const clash = Boolean(start && end && overlaps(start, end, booked));

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (end < start) { setError("The return date must be on or after the pick-up date."); return; }
    if (clash) { setError("Those dates overlap an existing booking. Please choose different dates."); return; }
    setBusy(true); setError(null);
    const { error } = await supabase.from("hire_bookings").insert({
      car_id: car.id, start_date: start, end_date: end, name: name.trim(), email: email.trim(),
      phone: phone.trim() || null, message: message.trim() || null, quote_pence: estimate,
    });
    setBusy(false);
    if (error) setError(error.message); else setSent(true);
  }

  if (car.status !== "available") {
    return <Card className="p-5"><p className="font-semibold">This car isn't taking bookings right now.</p></Card>;
  }
  if (sent) {
    return (
      <Card className="p-5">
        <Notice>
          Booking request sent for {date(start)} – {date(end)}. We'll confirm availability and the final price by email or phone.
        </Notice>
      </Card>
    );
  }

  return (
    <Card className="p-5">
      <h2 className="headline text-3xl">Book it</h2>
      <form onSubmit={submit} className="mt-4 space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Pick-up"><Input required type="date" min={today} value={start} onChange={(e) => { setStart(e.target.value); if (end && e.target.value > end) setEnd(e.target.value); }} /></Field>
          <Field label="Return"><Input required type="date" min={start || today} value={end} onChange={(e) => setEnd(e.target.value)} /></Field>
        </div>
        {days > 0 && (
          <div className={`rounded-lg px-3 py-2 text-sm ${clash ? "bg-red-500/10 text-red-300" : "bg-raised"}`}>
            {clash ? "Those dates overlap an existing booking." : (
              <>{days} {days === 1 ? "day" : "days"} · estimated <strong>{money(estimate)}</strong>
                {car.hire_deposit_pence ? <> + {money(car.hire_deposit_pence, true)} deposit</> : null}</>
            )}
          </div>
        )}
        <Field label="Your name"><Input required value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" /></Field>
        <Field label="Email"><Input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></Field>
        <Field label="Phone"><Input required type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" /></Field>
        <Field label="Anything else? (optional)"><Textarea rows={3} value={message} onChange={(e) => setMessage(e.target.value)} /></Field>
        {error && <ErrorBox>{error}</ErrorBox>}
        <Button type="submit" busy={busy} disabled={clash} className="w-full">Send booking request</Button>
        <p className="text-xs text-dim">No payment now. We'll confirm before anything is charged.</p>
      </form>
    </Card>
  );
}
