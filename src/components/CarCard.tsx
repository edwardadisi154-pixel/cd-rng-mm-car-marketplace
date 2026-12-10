import type { ReactNode } from "react";
import { Link } from "react-router";
import { ArrowUpRight, Fuel, Gauge, MapPin, Settings2 } from "lucide-react";
import type { Car } from "../lib/types";
import { miles, money } from "../lib/format";
import { CarPhoto } from "./CarPhoto";
import { Badge } from "./ui";

export function CarCard({ car, to, footer, badge }: { car: Car; to?: string; footer?: ReactNode; badge?: ReactNode }) {
  const isHire = car.listing_type === "hire";
  const body = (
    <>
      <div className="relative overflow-hidden">
        <CarPhoto src={car.photos[0]} alt={`${car.year} ${car.make} ${car.model}`} className="aspect-[16/11] w-full transition duration-500 group-hover:scale-105" />
        <div className="absolute inset-0 bg-gradient-to-t from-surface via-surface/10 to-transparent" />
        <div className="absolute left-3 top-3 flex flex-wrap items-start gap-1.5">
          {badge}
          {car.status === "reserved" && <Badge tone="yellow">Reserved</Badge>}
          {car.status === "sold" && <Badge tone="red">Sold</Badge>}
          {car.seller_type === "private" && <Badge>Private sale</Badge>}
          {car.spin_video_url ? <Badge>360°</Badge> : car.model_url ? <Badge>3D</Badge> : car.spin_photos?.length > 1 && <Badge>360°</Badge>}
        </div>
        <span className="absolute bottom-3 left-4 rounded bg-black/60 px-2 py-0.5 text-xs font-bold tracking-wider text-muted backdrop-blur">{car.year}</span>
        {to && (
          <span className="absolute bottom-3 right-3 grid size-9 place-items-center rounded-full bg-accent text-white opacity-0 transition duration-300 group-hover:opacity-100">
            <ArrowUpRight className="size-5" />
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col px-4 pb-4 pt-2">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-dim">{car.make}</p>
        <h3 className="headline mt-1 text-2xl">{car.model}{car.variant && <span className="text-muted"> {car.variant}</span>}</h3>
        <p className="headline mt-2 text-3xl text-accent">
          {isHire ? (
            <>
              {money(car.hire_daily_pence, true)}
              <span className="font-sans text-sm font-semibold not-italic normal-case text-muted"> / day</span>
            </>
          ) : (
            money(car.price_pence, true)
          )}
        </p>
        <ul className="mt-4 grid grid-cols-2 gap-x-3 gap-y-2 border-t border-line pt-4 text-sm text-muted">
          {!isHire && <li className="flex items-center gap-1.5"><Gauge className="size-4 text-dim" />{miles(car.mileage)}</li>}
          {car.fuel && <li className="flex items-center gap-1.5"><Fuel className="size-4 text-dim" />{car.fuel}</li>}
          {car.transmission && <li className="flex items-center gap-1.5"><Settings2 className="size-4 text-dim" />{car.transmission}</li>}
          {car.location && <li className="flex items-center gap-1.5"><MapPin className="size-4 text-dim" />{car.location}</li>}
        </ul>
        {footer && <div className="mt-auto pt-4">{footer}</div>}
      </div>
    </>
  );
  const cls = "group flex flex-col overflow-hidden rounded-2xl border border-line bg-surface transition duration-300";
  return to ? (
    <Link to={to} className={`${cls} hover:-translate-y-1 hover:border-accent/60 hover:shadow-[0_20px_60px_-20px_rgb(59_130_246/0.35)]`}>{body}</Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

export function CarGrid({ children, narrow = false }: { children: ReactNode; narrow?: boolean }) {
  return <div className={`grid gap-5 sm:grid-cols-2 ${narrow ? "" : "lg:grid-cols-3"}`}>{children}</div>;
}
