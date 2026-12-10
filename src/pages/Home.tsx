import { Link } from "react-router";
import { ArrowRight, CalendarDays, ClipboardList, Search, Tag, UserRoundCheck } from "lucide-react";
import { supabase } from "../lib/supabase";
import { unwrap, useAsync } from "../lib/useAsync";
import type { Car } from "../lib/types";
import { useSettings } from "../lib/settings";
import { money } from "../lib/format";
import { TAGLINE } from "../lib/config";
import { CarCard, CarGrid } from "../components/CarCard";
import { ButtonLink } from "../components/ui";
import { Container } from "../components/Layout";

export default function Home() {
  const { settings } = useSettings();
  const latest = useAsync(
    async () => unwrap(await supabase.from("cars").select("*").eq("listing_type", "sale").eq("status", "available")
      .order("created_at", { ascending: false }).limit(3)) as Car[],
    [],
  );

  const services = [
    {
      icon: Tag, title: "Cars for sale", to: "/buy",
      text: "Browse checked cars with clear prices, full specs and photos. Ask a question or arrange a viewing in a couple of taps.",
      cta: "Browse cars",
    },
    {
      icon: CalendarDays, title: "Cars for hire", to: "/hire",
      text: "Need a car for a day, a week or longer? Pick your dates, see the price, and send a booking request.",
      cta: "See hire cars",
    },
    {
      icon: Search, title: "Car sourcing", to: "/sourcing",
      text: `Tell us exactly what you want. For ${money(settings.sourcing_fee_pence)} you get ${settings.sourcing_days} days of cars matched to your needs — only ones that fit at least ${settings.match_threshold}%.`,
      cta: "Start sourcing",
    },
  ];

  return (
    <>
      <section className="bg-ink text-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:py-24">
          <p className="text-sm font-semibold uppercase tracking-widest text-brand-400">Buy · Hire · Source</p>
          <h1 className="mt-3 max-w-3xl text-4xl font-extrabold tracking-tight sm:text-6xl">{TAGLINE}</h1>
          <p className="mt-5 max-w-xl text-lg text-slate-300">
            One place for your next car: buy from our stock, hire by the day or week, or let us find the one that fits your
            budget and your list — then guide you through buying it.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink to="/buy" className="px-6 py-3 text-base">Browse cars for sale</ButtonLink>
            <ButtonLink to="/sourcing" variant="inverse" className="px-6 py-3 text-base">
              Find me a car
            </ButtonLink>
          </div>
        </div>
      </section>

      <Container>
        <div className="grid gap-5 md:grid-cols-3">
          {services.map((s) => (
            <Link key={s.to} to={s.to} className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-6 transition hover:-translate-y-0.5 hover:shadow-lg">
              <span className="grid size-11 place-items-center rounded-xl bg-brand-100 text-ink"><s.icon className="size-5" /></span>
              <h2 className="mt-4 text-lg font-bold">{s.title}</h2>
              <p className="mt-2 flex-1 text-slate-600">{s.text}</p>
              <span className="mt-5 inline-flex items-center gap-1 font-semibold">
                {s.cta} <ArrowRight className="size-4 transition group-hover:translate-x-1" />
              </span>
            </Link>
          ))}
        </div>
      </Container>

      <section className="border-y border-slate-200 bg-white">
        <Container>
          <h2 className="text-2xl font-bold tracking-tight">How car sourcing works</h2>
          <ol className="mt-6 grid gap-6 md:grid-cols-3">
            {[
              { icon: ClipboardList, t: "Tell us what you need", d: "Budget, make, body type, fuel, gearbox, mileage, must-have features — as much or as little as you like." },
              { icon: Search, t: `Get matched for ${settings.sourcing_days} days`, d: `Pay ${money(settings.sourcing_fee_pence)} once. Every car we have, including private sales, is scored against your list. You see the ones that fit at least ${settings.match_threshold}%, as soon as they come in.` },
              { icon: UserRoundCheck, t: "We guide you to the keys", d: "Found the one? Ask us to handle it: checks, history, negotiating, paperwork. We quote a fixed fee before we start." },
            ].map((s, i) => (
              <li key={s.t} className="flex gap-4">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-ink font-bold text-brand-400">{i + 1}</span>
                <div>
                  <h3 className="flex items-center gap-2 font-semibold"><s.icon className="size-4" />{s.t}</h3>
                  <p className="mt-1 text-slate-600">{s.d}</p>
                </div>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      {latest.data && latest.data.length > 0 && (
        <Container>
          <div className="mb-5 flex items-end justify-between">
            <h2 className="text-2xl font-bold tracking-tight">Just arrived</h2>
            <Link to="/buy" className="font-semibold hover:underline">See all cars</Link>
          </div>
          <CarGrid>{latest.data.map((c) => <CarCard key={c.id} car={c} to={`/buy/${c.id}`} />)}</CarGrid>
        </Container>
      )}
    </>
  );
}
