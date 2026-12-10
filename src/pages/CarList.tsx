import { useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { SlidersHorizontal } from "lucide-react";
import { supabase } from "../lib/supabase";
import { unwrap, useAsync } from "../lib/useAsync";
import type { Car } from "../lib/types";
import { BODY_TYPES, FUELS, TRANSMISSIONS } from "../lib/options";
import { CarCard, CarGrid } from "../components/CarCard";
import { Empty, ErrorBox, Field, Input, PageHeader, Select, Spinner } from "../components/ui";
import { Container } from "../components/Layout";

const priceOf = (c: Car) => (c.listing_type === "hire" ? c.hire_daily_pence : c.price_pence) ?? 0;

type Sort = "newest" | "price_asc" | "price_desc" | "mileage" | "year";

export default function CarList({ type }: { type: "sale" | "hire" }) {
  const cars = useAsync(
    async () => unwrap(await supabase.from("cars").select("*").eq("listing_type", type).neq("status", "sold")
      .order("created_at", { ascending: false })) as Car[],
    [type],
  );

  const [params] = useSearchParams();
  const [make, setMake] = useState(params.get("make") ?? "");
  const [maxPrice, setMaxPrice] = useState((params.get("max") ?? "").replace(/\D/g, ""));
  const [fuel, setFuel] = useState("");
  const [gearbox, setGearbox] = useState("");
  const [body, setBody] = useState("");
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<Sort>("newest");
  const [showFilters, setShowFilters] = useState(false);

  const makes = useMemo(() => [...new Set([...(cars.data ?? []).map((c) => c.make), ...(make ? [make] : [])])].sort(), [cars.data, make]);

  const shown = useMemo(() => {
    const max = Number(maxPrice) * 100;
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    const list = (cars.data ?? []).filter((c) =>
      (!make || c.make === make) &&
      (!maxPrice || priceOf(c) <= max) &&
      (!fuel || c.fuel === fuel) &&
      (!gearbox || c.transmission === gearbox) &&
      (!body || c.body_type === body) &&
      words.every((w) => `${c.make} ${c.model} ${c.variant ?? ""} ${c.colour ?? ""} ${c.location ?? ""}`.toLowerCase().includes(w)),
    );
    const sorters: Record<Sort, (a: Car, b: Car) => number> = {
      newest: () => 0,
      price_asc: (a, b) => priceOf(a) - priceOf(b),
      price_desc: (a, b) => priceOf(b) - priceOf(a),
      mileage: (a, b) => (a.mileage ?? Infinity) - (b.mileage ?? Infinity),
      year: (a, b) => b.year - a.year,
    };
    return [...list].sort(sorters[sort]);
  }, [cars.data, make, maxPrice, fuel, gearbox, body, q, sort]);

  const hire = type === "hire";
  const filtered = Boolean(make || maxPrice || fuel || gearbox || body || q);

  return (
    <Container>
      <PageHeader
        eyebrow={hire ? "Hire" : "Buy"}
        title={hire ? "Cars for hire" : "Cars for sale"}
        intro={hire
          ? "Choose a car, pick your dates and send a booking request. Weekly rates apply automatically for longer hires."
          : "Every car comes with full specs and photos. Send us a question or book a viewing from the car's page."}
      />

      <div className="mb-6 rounded-2xl border border-line bg-surface p-4">
        <div className="flex gap-3">
          <Input placeholder="Search make, model, colour, town…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search" />
          <button type="button" onClick={() => setShowFilters(!showFilters)} aria-expanded={showFilters}
            className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-line-strong px-3 text-sm font-medium md:hidden">
            <SlidersHorizontal className="size-4" /> Filters
          </button>
        </div>
        <div className={`${showFilters ? "grid" : "hidden"} mt-4 grid-cols-2 gap-3 md:grid md:grid-cols-6`}>
          <Field label="Make">
            <Select value={make} onChange={(e) => setMake(e.target.value)}>
              <option value="">Any</option>
              {makes.map((m) => <option key={m}>{m}</option>)}
            </Select>
          </Field>
          <Field label={hire ? "Max £ per day" : "Max price £"}>
            <Input inputMode="numeric" placeholder="Any" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value.replace(/\D/g, ""))} />
          </Field>
          <Field label="Fuel">
            <Select value={fuel} onChange={(e) => setFuel(e.target.value)}>
              <option value="">Any</option>{FUELS.map((f) => <option key={f}>{f}</option>)}
            </Select>
          </Field>
          <Field label="Gearbox">
            <Select value={gearbox} onChange={(e) => setGearbox(e.target.value)}>
              <option value="">Any</option>{TRANSMISSIONS.map((f) => <option key={f}>{f}</option>)}
            </Select>
          </Field>
          <Field label="Body">
            <Select value={body} onChange={(e) => setBody(e.target.value)}>
              <option value="">Any</option>{BODY_TYPES.map((f) => <option key={f}>{f}</option>)}
            </Select>
          </Field>
          <Field label="Sort by">
            <Select value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
              <option value="newest">Newest listed</option>
              <option value="price_asc">Price: low to high</option>
              <option value="price_desc">Price: high to low</option>
              {!hire && <option value="mileage">Lowest mileage</option>}
              <option value="year">Newest car</option>
            </Select>
          </Field>
        </div>
      </div>

      {cars.loading ? <Spinner /> : cars.error ? <ErrorBox>Couldn't load cars: {cars.error}</ErrorBox> : shown.length === 0 ? (
        <Empty title={filtered ? "No cars match those filters" : "No cars listed yet"}>
          {filtered ? "Try widening your search." : "New cars are added regularly — check back soon."}
        </Empty>
      ) : (
        <>
          <p className="mb-4 text-sm text-dim">{shown.length} {shown.length === 1 ? "car" : "cars"}</p>
          <CarGrid>{shown.map((c) => <CarCard key={c.id} car={c} to={`/${hire ? "hire" : "buy"}/${c.id}`} />)}</CarGrid>
        </>
      )}
    </Container>
  );
}
