import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import type { Car } from "../lib/types";
import { carTitle, miles, money } from "../lib/format";
import { Spin360 } from "./Spin360";
import { CarModel } from "./CarModel";
import { SpinVideo } from "./SpinVideo";
import { CarPhoto } from "./CarPhoto";

/** One car at a time, big: its turntable video, else its 3D model, else its 360° spin, else its main photo, with arrows to step through the line-up and a link to its full page. */
export function Spotlight({ cars, hire }: { cars: Car[]; hire: boolean }) {
  const [i, setI] = useState(0);
  const navigate = useNavigate();
  if (cars.length === 0) return null;
  const idx = i % cars.length;
  const c = cars[idx];
  const to = `/${hire ? "hire" : "buy"}/${c.id}`;
  const step = (d: number) => setI((idx + d + cars.length) % cars.length);

  const specs = [
    String(c.year),
    !hire && c.mileage != null ? miles(c.mileage) : null,
    c.fuel,
    c.transmission,
    c.engine_size ? `${c.engine_size} L` : null,
    c.colour,
  ].filter(Boolean) as string[];

  return (
    <div className="grid overflow-hidden rounded-3xl border border-line bg-surface lg:grid-cols-[1fr_360px]">
      {c.spin_video_url ? (
        <SpinVideo key={c.id} src={c.spin_video_url} alt={carTitle(c)} className="aspect-[16/10] w-full" onTap={() => navigate(to)} />
      ) : c.model_url ? (
        <CarModel key={c.id} url={c.model_url} className="aspect-[16/10] w-full" onTap={() => navigate(to)}
          fallback={<CarPhoto src={c.photos[0]} alt={carTitle(c)} className="size-full" />} />
      ) : c.spin_photos?.length > 1 ? (
        <Spin360 key={c.id} frames={c.spin_photos} alt={carTitle(c)} className="aspect-[16/10] w-full" onTap={() => navigate(to)} />
      ) : (
        <Link to={to} className="block overflow-hidden">
          <CarPhoto src={c.photos[0]} alt={carTitle(c)} className="aspect-[16/10] w-full transition duration-500 hover:scale-105" />
        </Link>
      )}

      <div className="flex flex-col border-t border-line p-6 sm:p-8 lg:border-l lg:border-t-0">
        <p className="text-xs font-bold uppercase tracking-[0.25em] text-dim">
          {hire ? "In the fleet" : "In the showroom"} · {idx + 1} / {cars.length}
        </p>
        <p className="mt-4 text-sm font-semibold uppercase tracking-widest text-muted">{c.year} · {c.make}</p>
        <h2 className="headline mt-1 text-4xl sm:text-5xl">
          {c.model} {c.variant && <span className="text-muted">{c.variant}</span>}
        </h2>
        <p className="headline mt-3 text-4xl text-accent">
          {hire ? <>{money(c.hire_daily_pence, true)}<span className="ml-1 text-base not-italic text-muted">/ day</span></> : money(c.price_pence, true)}
        </p>
        <div className="mt-5 flex flex-wrap gap-1.5">
          {specs.map((s) => <span key={s} className="rounded-md bg-raised px-2 py-1 text-xs font-semibold">{s}</span>)}
        </div>

        <div className="mt-auto pt-8">
          <Link to={to}
            className="flex items-center justify-between rounded-xl bg-accent px-5 py-3 text-sm font-bold uppercase tracking-wider text-white transition hover:bg-accent-deep">
            {hire ? "See full specs & book" : "See full specs"} <ArrowRight className="size-4" />
          </Link>
          {cars.length > 1 && (
            <div className="mt-3 flex gap-2">
              <button type="button" onClick={() => step(-1)} aria-label="Previous car"
                className="grid flex-1 place-items-center rounded-xl border border-line-strong py-2.5 text-muted transition hover:border-accent hover:text-fg">
                <ChevronLeft className="size-5" />
              </button>
              <button type="button" onClick={() => step(1)} aria-label="Next car"
                className="grid flex-1 place-items-center rounded-xl border border-line-strong py-2.5 text-muted transition hover:border-accent hover:text-fg">
                <ChevronRight className="size-5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
