import { useState } from "react";
import { Image, Rotate3d } from "lucide-react";
import type { Car } from "../lib/types";
import { carTitle, miles } from "../lib/format";
import { Spin360 } from "./Spin360";
import { Gallery } from "./CarSpecs";

/** Car page header: the real car in 360° when we've shot one, plus the photo gallery. */
export function CarShowcase({ car }: { car: Car }) {
  const hasSpin = car.spin_photos?.length > 1;
  const [view, setView] = useState<"spin" | "photos">(hasSpin ? "spin" : "photos");
  if (!hasSpin) return <Gallery car={car} />;

  const chips = [
    String(car.year),
    car.listing_type !== "hire" && car.mileage != null ? miles(car.mileage) : null,
    car.fuel,
    car.transmission,
    car.engine_size ? `${car.engine_size} L` : null,
  ].filter(Boolean) as string[];

  const tab = (v: "spin" | "photos", label: string, Icon: typeof Image) => (
    <button type="button" role="tab" aria-selected={view === v} onClick={() => setView(v)}
      className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider transition ${
        view === v ? "bg-accent text-white" : "text-muted hover:text-fg"}`}>
      <Icon className="size-3.5" />{label}
    </button>
  );

  return (
    <div>
      <div className="mb-3 inline-flex gap-1 rounded-full border border-line bg-surface p-1" role="tablist" aria-label="View">
        {tab("spin", "360° view", Rotate3d)}
        {car.photos.length > 0 && tab("photos", `Photos (${car.photos.length})`, Image)}
      </div>
      {view === "spin" ? (
        <Spin360 frames={car.spin_photos} alt={carTitle(car)} className="aspect-[16/10] rounded-2xl border border-line">
          <div className="pointer-events-none absolute left-3 top-3 hidden max-w-[60%] sm:flex flex-wrap gap-1.5">
            {chips.map((c) => (
              <span key={c} className="rounded-md bg-black/55 px-2 py-1 text-xs font-semibold text-fg backdrop-blur">{c}</span>
            ))}
          </div>
        </Spin360>
      ) : (
        <Gallery car={car} />
      )}
    </div>
  );
}
