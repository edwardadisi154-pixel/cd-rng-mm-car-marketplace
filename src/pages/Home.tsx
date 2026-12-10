import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { ArrowRight, ArrowUpRight, CalendarDays, Search, Tag } from "lucide-react";
import { supabase } from "../lib/supabase";
import { unwrap, useAsync } from "../lib/useAsync";
import type { Car } from "../lib/types";
import { useSettings } from "../lib/settings";
import { money } from "../lib/format";
import { MAKES } from "../lib/options";
import { CarCard, CarGrid } from "../components/CarCard";
import { CarSilhouette } from "../components/CarSilhouette";
import { ScoreGauge } from "../components/ScoreGauge";
import { ButtonLink, Eyebrow } from "../components/ui";

type Tab = "buy" | "hire" | "source";

export default function Home() {
  const { settings } = useSettings();
  const latest = useAsync(
    async () => unwrap(await supabase.from("cars").select("*").eq("listing_type", "sale").eq("status", "available")
      .order("created_at", { ascending: false }).limit(6)) as Car[],
    [],
  );
  const heroPhoto = latest.data?.find((c) => c.photos.length)?.photos[0];
  const fee = money(settings.sourcing_fee_pence);

  const ticker = [
    `${settings.match_threshold}% match or nothing`, `${fee} for ${settings.sourcing_days} days`, "Private sales you won't see elsewhere",
    "Hire by the day or week", "Guided purchase, fixed fee", "No wading through ads that don't fit",
  ];

  return (
    <>
      {/* ---------- Hero ---------- */}
      <section className="relative isolate overflow-hidden border-b border-line">
        {heroPhoto ? (
          <>
            <img src={heroPhoto} alt="" className="absolute inset-0 -z-20 size-full object-cover opacity-40" />
            <div className="absolute inset-0 -z-10 bg-gradient-to-r from-bg via-bg/85 to-bg/30" />
          </>
        ) : (
          <>
            <div className="bg-grid absolute inset-0 -z-20" />
            <div className="absolute -right-40 top-10 -z-10 size-[640px] rounded-full bg-accent/15 blur-[140px]" />
            <CarSilhouette className="absolute -right-24 bottom-6 -z-10 hidden w-[720px] text-white/[0.07] lg:block" />
          </>
        )}
        {/* speed streaks */}
        <div aria-hidden className="absolute inset-y-0 right-0 -z-10 hidden w-1/2 lg:block">
          {[18, 34, 52, 70, 84].map((t, i) => (
            <span key={t} className="absolute right-0 h-px bg-gradient-to-l from-accent/60 to-transparent" style={{ top: `${t}%`, width: `${40 + i * 12}%` }} />
          ))}
        </div>

        <div className="mx-auto max-w-7xl px-4 pb-16 pt-16 sm:px-6 sm:pb-24 sm:pt-24">
          <Eyebrow>Buy · Hire · Source</Eyebrow>
          <h1 className="headline mt-5 max-w-4xl text-[15vw] sm:text-8xl lg:text-9xl">
            Drive <span className="text-outline">what</span><br />
            <span className="text-accent text-glow">you want.</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg text-muted">
            Buy from our stock, hire by the day or week, or tell us exactly what you're after and we'll match you to it —
            then guide you all the way to the keys.
          </p>
          <QuickSearch />
        </div>
      </section>

      {/* ---------- Ticker ---------- */}
      <div className="overflow-hidden border-b border-line bg-accent py-3 text-white" aria-hidden>
        <div className="flex w-max animate-ticker gap-10">
          {[...ticker, ...ticker].map((t, i) => (
            <span key={i} className="headline flex items-center gap-10 whitespace-nowrap text-xl">{t}<span>✦</span></span>
          ))}
        </div>
      </div>

      {/* ---------- Services ---------- */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="grid gap-px overflow-hidden rounded-3xl border border-line bg-line md:grid-cols-3">
          {[
            { n: "01", icon: Tag, title: "Buy", to: "/buy", text: "Checked cars, honest prices, full specs. Ask a question or book a viewing in two taps.", cta: "Browse stock" },
            { n: "02", icon: CalendarDays, title: "Hire", to: "/hire", text: "A day, a week or longer. Pick your dates, see the price, send the request.", cta: "See hire cars" },
            { n: "03", icon: Search, title: "Source", to: "/sourcing", text: `Tell us the car you want. ${fee} gets you ${settings.sourcing_days} days of cars that fit at least ${settings.match_threshold}%.`, cta: "Find my car" },
          ].map((s) => (
            <Link key={s.n} to={s.to} className="group relative flex min-h-[320px] flex-col bg-surface p-8 transition hover:bg-raised">
              <span className="headline text-7xl text-white/5 transition group-hover:text-accent/20">{s.n}</span>
              <s.icon className="mt-6 size-7 text-accent" />
              <h2 className="headline mt-3 text-4xl">{s.title}</h2>
              <p className="mt-3 flex-1 text-muted">{s.text}</p>
              <span className="mt-6 inline-flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-fg group-hover:text-accent">
                {s.cta} <ArrowRight className="size-4 transition group-hover:translate-x-1" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* ---------- Sourcing pitch ---------- */}
      <section className="relative overflow-hidden border-y border-line bg-surface">
        <div className="absolute -left-32 top-1/2 size-[480px] -translate-y-1/2 rounded-full bg-accent/10 blur-[120px]" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-2">
          <div>
            <Eyebrow>Car sourcing</Eyebrow>
            <h2 className="headline mt-4 text-5xl sm:text-6xl">
              {settings.match_threshold}% match<br /><span className="text-accent">or nothing.</span>
            </h2>
            <p className="mt-5 max-w-lg text-muted">
              Every car we hold — including private sales that are never advertised — is scored against your wish list.
              You only see the ones that genuinely fit. Found the one? We'll handle the checks, the haggling and the paperwork.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <ButtonLink to="/sourcing" className="px-6 py-3.5">Start for {fee}</ButtonLink>
              <span className="text-sm text-dim">{settings.sourcing_days} days · unlimited matches</span>
            </div>
          </div>
          <div className="space-y-3">
            {[
              { s: 100, t: "2020 Volkswagen Golf 1.5 TSI", d: "Exactly what you asked for" },
              { s: 92, t: "2021 Volkswagen Golf 1.0 TSI", d: "Private sale · £500 over budget" },
              { s: 85, t: "2019 Seat Leon FR", d: "Different make, ticks everything else" },
            ].map((m, i) => (
              <div key={m.t} className="flex items-center gap-5 rounded-2xl border border-line bg-bg/70 p-4 backdrop-blur" style={{ marginLeft: `${i * 24}px` }}>
                <ScoreGauge score={m.s} />
                <div>
                  <p className="font-semibold">{m.t}</p>
                  <p className="text-sm text-dim">{m.d}</p>
                </div>
              </div>
            ))}
            <p className="pl-1 text-xs text-dim">Example matches</p>
          </div>
        </div>
      </section>

      {/* ---------- Latest ---------- */}
      {latest.data && latest.data.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
          <div className="mb-8 flex items-end justify-between gap-4">
            <div>
              <Eyebrow>Fresh in</Eyebrow>
              <h2 className="headline mt-3 text-5xl">Just arrived</h2>
            </div>
            <Link to="/buy" className="inline-flex items-center gap-1 text-sm font-bold uppercase tracking-wider hover:text-accent">
              All cars <ArrowUpRight className="size-4" />
            </Link>
          </div>
          <CarGrid>{latest.data.slice(0, 3).map((c) => <CarCard key={c.id} car={c} to={`/buy/${c.id}`} />)}</CarGrid>
        </section>
      )}
    </>
  );
}

function QuickSearch() {
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>("buy");
  const [make, setMake] = useState("");
  const [max, setMax] = useState("");

  function go(e: FormEvent) {
    e.preventDefault();
    const q = new URLSearchParams();
    if (tab !== "source" && make) q.set("make", make);
    if (max) q.set("max", max);
    const path = tab === "buy" ? "/buy" : tab === "hire" ? "/hire" : "/sourcing/new";
    navigate(`${path}${q.size ? `?${q}` : ""}`);
  }

  const tabs: [Tab, string][] = [["buy", "Buy"], ["hire", "Hire"], ["source", "Find me one"]];

  return (
    <form onSubmit={go} className="mt-10 max-w-3xl rounded-2xl border border-white/10 bg-surface/80 p-2 shadow-2xl backdrop-blur-xl">
      <div className="flex gap-1 p-1" role="tablist" aria-label="What would you like to do?">
        {tabs.map(([t, l]) => (
          <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)}
            className={`rounded-lg px-4 py-2 text-sm font-bold uppercase tracking-wider transition ${tab === t ? "bg-accent text-white" : "text-muted hover:text-fg"}`}>
            {l}
          </button>
        ))}
      </div>
      <div className="grid gap-2 p-1 sm:grid-cols-[1fr_1fr_auto]">
        {tab !== "source" ? (
          <select value={make} onChange={(e) => setMake(e.target.value)} aria-label="Make"
            className="rounded-xl border border-line-strong bg-bg px-4 py-3.5 text-fg focus:border-accent focus:outline-none">
            <option value="">Any make</option>
            {MAKES.map((m) => <option key={m}>{m}</option>)}
          </select>
        ) : (
          <div className="flex items-center rounded-xl border border-line-strong bg-bg px-4 py-3.5 text-sm text-muted">Tell us the rest on the next page</div>
        )}
        <div className="relative">
          <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-dim">£</span>
          <input inputMode="numeric" value={max} onChange={(e) => setMax(e.target.value.replace(/\D/g, ""))}
            placeholder={tab === "hire" ? "Max per day" : tab === "source" ? "Your budget" : "Max price"} aria-label="Maximum price"
            className="w-full rounded-xl border border-line-strong bg-bg py-3.5 pl-8 pr-4 text-fg placeholder:text-dim focus:border-accent focus:outline-none" />
        </div>
        <button type="submit" className="inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-7 py-3.5 font-bold uppercase tracking-wider text-white transition hover:glow">
          <Search className="size-4" />{tab === "source" ? "Start" : "Search"}
        </button>
      </div>
    </form>
  );
}
