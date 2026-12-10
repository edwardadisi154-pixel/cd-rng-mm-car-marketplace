import type { ReactNode } from "react";
import { Link } from "react-router";
import { Fuel, Gauge, MapPin, Settings2 } from "lucide-react";
import type { Car } from "../lib/types";
import { carTitle, miles, money } from "../lib/format";
import { CarPhoto } from "./CarPhoto";
import { Badge } from "./ui";

export function CarCard({ car, to, footer, badge }: { car: Car; to?: string; footer?: ReactNode; badge?: ReactNode }) {
  const isHire = car.listing_type === "hire";
  const body = (
    <>
      <div className="relative">
        <CarPhoto src={car.photos[0]} alt={carTitle(car)} className="aspect-[4/3] w-full" />
        <div className="absolute left-3 top-3 flex gap-2">
          {badge}
          {car.status === "reserved" && <Badge tone="yellow">Reserved</Badge>}
          {car.status === "sold" && <Badge tone="red">Sold</Badge>}
          {car.seller_type === "private" && <Badge>Private sale</Badge>}
        </div>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="font-semibold leading-snug">{carTitle(car)}</h3>
        <p className="mt-1 text-xl font-bold">
          {isHire ? (
            <>
              {money(car.hire_daily_pence, true)}
              <span className="text-sm font-medium text-slate-500"> / day</span>
            </>
          ) : (
            money(car.price_pence, true)
          )}
        </p>
        <ul className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1.5 text-sm text-slate-600">
          {!isHire && <li className="flex items-center gap-1.5"><Gauge className="size-4" />{miles(car.mileage)}</li>}
          {car.fuel && <li className="flex items-center gap-1.5"><Fuel className="size-4" />{car.fuel}</li>}
          {car.transmission && <li className="flex items-center gap-1.5"><Settings2 className="size-4" />{car.transmission}</li>}
          {car.location && <li className="flex items-center gap-1.5"><MapPin className="size-4" />{car.location}</li>}
        </ul>
        {footer && <div className="mt-auto pt-4">{footer}</div>}
      </div>
    </>
  );
  const cls = "flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition";
  return to ? (
    <Link to={to} className={`${cls} hover:-translate-y-0.5 hover:shadow-lg`}>{body}</Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

export function CarGrid({ children, narrow = false }: { children: ReactNode; narrow?: boolean }) {
  return <div className={`grid gap-5 sm:grid-cols-2 ${narrow ? "" : "lg:grid-cols-3"}`}>{children}</div>;
}
