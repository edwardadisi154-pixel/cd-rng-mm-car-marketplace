import { useState } from "react";
import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import type { Car } from "../lib/types";
import { carTitle, miles } from "../lib/format";
import { CarPhoto } from "./CarPhoto";

export function Gallery({ car }: { car: Car }) {
  const [i, setI] = useState(0);
  const photos = car.photos;
  const n = photos.length;
  return (
    <div>
      <div className="relative overflow-hidden rounded-2xl bg-slate-100">
        <CarPhoto src={photos[i]} alt={`${carTitle(car)} — photo ${i + 1} of ${Math.max(n, 1)}`} className="aspect-[16/10] w-full" />
        {n > 1 && (
          <>
            <button type="button" aria-label="Previous photo" onClick={() => setI((i - 1 + n) % n)}
              className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2 shadow hover:bg-white">
              <ChevronLeft className="size-5" />
            </button>
            <button type="button" aria-label="Next photo" onClick={() => setI((i + 1) % n)}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2 shadow hover:bg-white">
              <ChevronRight className="size-5" />
            </button>
            <span className="absolute bottom-3 right-3 rounded-full bg-black/60 px-2.5 py-1 text-xs text-white">{i + 1} / {n}</span>
          </>
        )}
      </div>
      {n > 1 && (
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {photos.map((p, j) => (
            <button key={p} type="button" onClick={() => setI(j)} aria-label={`Show photo ${j + 1}`}
              className={`shrink-0 overflow-hidden rounded-lg border-2 ${j === i ? "border-brand-500" : "border-transparent"}`}>
              <img src={p} alt="" className="h-16 w-24 object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function SpecTable({ car }: { car: Car }) {
  const rows: [string, string | number | null][] = [
    ["Year", car.year],
    ["Mileage", car.mileage != null ? miles(car.mileage) : null],
    ["Fuel", car.fuel],
    ["Gearbox", car.transmission],
    ["Body", car.body_type],
    ["Engine", car.engine_size ? `${car.engine_size} L` : null],
    ["Colour", car.colour],
    ["Doors", car.doors],
    ["Seats", car.seats],
    ["Location", car.location],
    ["Seller", car.seller_type === "private" ? "Private seller" : "Dealer"],
  ];
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      {/* Each cell draws its own bottom/right border; the negative margins tuck the outer ones under the frame. */}
      <dl className="-mb-px -mr-px grid grid-cols-2 text-sm sm:grid-cols-3">
        {rows.filter(([, v]) => v != null && v !== "").map(([k, v]) => (
          <div key={k} className="border-b border-r border-slate-200 px-4 py-3">
            <dt className="text-slate-500">{k}</dt>
            <dd className="font-semibold">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function FeatureList({ features }: { features: string[] }) {
  if (!features.length) return null;
  return (
    <ul className="grid gap-2 text-sm sm:grid-cols-2">
      {features.map((f) => (
        <li key={f} className="flex items-center gap-2"><Check className="size-4 text-emerald-600" />{f}</li>
      ))}
    </ul>
  );
}
