import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { ArrowRight, Search, X } from "lucide-react";
import { supabase } from "../lib/supabase";
import { unwrap, useAsync } from "../lib/useAsync";
import type { Car } from "../lib/types";
import { money } from "../lib/format";
import { useSettings } from "../lib/settings";
import { CarCard, CarGrid } from "../components/CarCard";
import { Spotlight } from "../components/Spotlight";
import { ButtonLink, ErrorBox, Eyebrow, Spinner } from "../components/ui";
import { Container } from "../components/Layout";

const priceOf = (c: Car) => (c.listing_type === "hire" ? c.hire_daily_pence : c.price_pence) ?? 0;

type Sort = "featured" | "price_asc" | "price_desc" | "year";

const SORTS: [Sort, string][] = [
  ["featured", "Latest arrivals"],
  ["price_asc", "Price: low to high"],
  ["price_desc", "Price: high to low"],
  ["year", "Newest car"],
];

/** A curated showroom of the cars you've listed: category tabs and a sort, no classifieds-style filters. */
export default function CarList({ type }: { type: "sale" | "hire" }) {
  const hire = type === "hire";
  const { settings } = useSettings();
  const cars = useAsync(
    async () => unwrap(await supabase.from("cars").select("*").eq("listing_type", type).neq("status", "sold")
      .order("created_at", { ascending: false })) as Car[],
    [type],
  );

  // A make / budget picked in the home page's quick search arrives in the URL.
  const [params, setParams] = useSearchParams();
  const make = params.get("make") ?? "";
  const max = Number((params.get("max") ?? "").replace(/\D/g, "")) * 100;

  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState<Sort>("featured");

  const all = useMemo(() => cars.data ?? [], [cars.data]);
  const categories = useMemo(
    () => ["All", ...[...new Set(all.map((c) => c.body_type).filter((b): b is string => Boolean(b)))].sort()],
    [all],
  );

  const shown = useMemo(() => {
    const list = all.filter((c) =>
      (category === "All" || c.body_type === category) &&
      (!make || c.make === make) &&
      (!max || priceOf(c) <= max));
    const by: Record<Sort, (a: Car, b: Car) => number> = {
      featured: () => 0,
      price_asc: (a, b) => priceOf(a) - priceOf(b),
      price_desc: (a, b) => priceOf(b) - priceOf(a),
      year: (a, b) => b.year - a.year,
    };
    return [...list].sort(by[sort]);
  }, [all, category, make, max, sort]);

  const narrowed = Boolean(make || max);

  return (
    <>
      {/* ---------- Intro ---------- */}
      <section className="relative isolate overflow-hidden border-b border-line">
        <div className="absolute -right-40 -top-40 -z-10 size-[520px] rounded-full bg-accent/10 blur-[140px]" />
        <div className="mx-auto max-w-7xl px-4 pb-10 pt-14 sm:px-6 sm:pt-20">
          <Eyebrow>{hire ? "Hire" : "Buy"}</Eyebrow>
          <h1 className="headline mt-4 text-6xl sm:text-8xl">
            {hire ? <>Our <span className="text-accent">fleet</span></> : <>The <span className="text-accent">showroom</span></>}
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-muted">
            {hire
              ? "Hand-picked, serviced and ready to go. Choose a car, pick your dates and we'll confirm your booking. Weekly rates apply automatically for 7 days or more."
              : "Every car here is chosen and checked by us. Full specs and photos on each one; ask a question or book a viewing straight from its page."}
          </p>
          {!cars.loading && all.length > 0 && (
            <p className="mt-6 text-sm font-bold uppercase tracking-[0.2em] text-dim">
              <span className="text-fg">{all.length}</span> {all.length === 1 ? "car" : "cars"} {hire ? "available to hire" : "in stock"}
            </p>
          )}
        </div>

        {/* Category tabs + sort */}
        {all.length > 0 && (
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 pb-6 sm:px-6">
            <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1" role="tablist" aria-label="Category">
              {categories.map((c) => (
                <button key={c} type="button" role="tab" aria-selected={category === c} onClick={() => setCategory(c)}
                  className={`shrink-0 rounded-full px-4 py-2 text-sm font-bold uppercase tracking-wider transition ${
                    category === c ? "bg-accent text-white" : "border border-line-strong text-muted hover:border-dim hover:text-fg"}`}>
                  {c}
                </button>
              ))}
            </div>
            <label className="flex items-center gap-2 text-sm text-dim">
              Sort
              <select value={sort} onChange={(e) => setSort(e.target.value as Sort)}
                className="rounded-full border border-line-strong bg-bg px-3 py-2 text-sm font-semibold text-fg focus:border-accent focus:outline-none">
                {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </label>
          </div>
        )}
      </section>

      <Container>
        {!cars.loading && shown.length > 0 && (
          <div className="mb-14">
            <Spotlight cars={shown} hire={hire} />
          </div>
        )}

        {narrowed && (
          <div className="mb-6 flex flex-wrap items-center gap-2 text-sm">
            <span className="text-dim">Showing</span>
            {make && <span className="rounded-full bg-raised px-3 py-1 font-semibold">{make}</span>}
            {max > 0 && <span className="rounded-full bg-raised px-3 py-1 font-semibold">up to {money(max, true)}{hire ? " / day" : ""}</span>}
            <button type="button" onClick={() => setParams({})} className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-dim hover:text-fg">
              <X className="size-4" /> Show all
            </button>
          </div>
        )}

        {cars.loading ? <Spinner /> : cars.error ? <ErrorBox>Couldn't load cars: {cars.error}</ErrorBox> :
          all.length === 0 ? <ComingSoon hire={hire} email={settings.contact_email} phone={settings.contact_phone} /> :
          shown.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-line-strong bg-surface px-6 py-14 text-center">
              <p className="headline text-3xl">Nothing in that line-up right now</p>
              <p className="mt-2 text-muted">Try another category, or let us find one for you.</p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <button type="button" onClick={() => { setCategory("All"); setParams({}); }}
                  className="rounded-xl border border-line-strong px-4 py-2.5 text-sm font-semibold hover:border-accent hover:text-accent">See all cars</button>
                <ButtonLink to="/sourcing"><Search className="size-4" />Find me one</ButtonLink>
              </div>
            </div>
          ) : hire ? null : (
            <CarGrid>
              {shown.map((c) => (
                <CarCard key={c.id} car={c} to={`/${hire ? "hire" : "buy"}/${c.id}`}
                  footer={
                    <span className="flex items-center justify-between rounded-xl border border-line-strong px-4 py-2.5 text-sm font-bold uppercase tracking-wider transition group-hover:border-accent group-hover:bg-accent group-hover:text-white">
                      {hire ? "Book it" : "View car"} <ArrowRight className="size-4" />
                    </span>
                  } />
              ))}
            </CarGrid>
          )}

        {all.length > 0 && (
          <div className="mt-16 flex flex-wrap items-center justify-between gap-6 rounded-3xl border border-line bg-surface p-8">
            <div>
              <h2 className="headline text-3xl">{hire ? "Need something different?" : "Not seeing the one?"}</h2>
              <p className="mt-1 text-muted">
                {hire
                  ? "Tell us what you need and when, and we'll see what we can arrange."
                  : "Tell us exactly what you want and we'll match you to cars, including private sales we never list here."}
              </p>
            </div>
            <ButtonLink to="/sourcing" variant="outline">Let us find it <ArrowRight className="size-4" /></ButtonLink>
          </div>
        )}
      </Container>
    </>
  );
}

function ComingSoon({ hire, email, phone }: { hire: boolean; email: string | null; phone: string | null }) {
  return (
    <div className="relative isolate overflow-hidden rounded-3xl border border-line bg-surface px-6 py-16 text-center">
      <div className="absolute left-1/2 top-0 -z-10 size-80 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent/10 blur-3xl" />
      <p className="headline text-4xl sm:text-5xl">{hire ? "The fleet's on its way" : "New stock arriving soon"}</p>
      <p className="mx-auto mt-3 max-w-lg text-muted">
        {hire
          ? "We're getting our hire cars ready. In the meantime, get in touch and we'll sort something out for your dates."
          : "We're preparing our first cars for the showroom. Can't wait? Tell us what you're after and we'll find it for you."}
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <ButtonLink to="/sourcing"><Search className="size-4" />Find me a car</ButtonLink>
        {email && <a href={`mailto:${email}`} className="inline-flex items-center rounded-xl border border-line-strong px-4 py-2.5 text-sm font-semibold hover:border-accent hover:text-accent">{email}</a>}
        {phone && <a href={`tel:${phone.replace(/\s/g, "")}`} className="inline-flex items-center rounded-xl border border-line-strong px-4 py-2.5 text-sm font-semibold hover:border-accent hover:text-accent">{phone}</a>}
      </div>
      <p className="mt-6 text-xs text-dim"><Link to="/" className="hover:text-fg">Back to home</Link></p>
    </div>
  );
}
