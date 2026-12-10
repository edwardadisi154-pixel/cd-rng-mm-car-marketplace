import { useState } from "react";
import { Box, Image } from "lucide-react";
import type { Car } from "../lib/types";
import { miles } from "../lib/format";
import { Car3DStage } from "./Car3DStage";
import { Gallery } from "./CarSpecs";

/** Car page header visual: the 3D car (default) or the real photos. */
export function CarShowcase({ car }: { car: Car }) {
  const [view, setView] = useState<"3d" | "photos">("3d");
  const chips = [
    String(car.year),
    car.listing_type !== "hire" && car.mileage != null ? miles(car.mileage) : null,
    car.fuel,
    car.transmission,
    car.engine_size ? `${car.engine_size} L` : null,
  ].filter(Boolean) as string[];

  const tab = (v: "3d" | "photos", label: string, Icon: typeof Box) => (
    <button type="button" role="tab" aria-selected={view === v} onClick={() => setView(v)}
      className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider transition ${
        view === v ? "bg-accent text-white" : "text-muted hover:text-fg"}`}>
      <Icon className="size-3.5" />{label}
    </button>
  );

  return (
    <div>
      <div className="mb-3 inline-flex gap-1 rounded-full border border-line bg-surface p-1" role="tablist" aria-label="View">
        {tab("3d", "3D view", Box)}
        {tab("photos", `Photos${car.photos.length ? ` (${car.photos.length})` : ""}`, Image)}
      </div>
      {view === "3d" ? (
        <Car3DStage colour={car.colour} className="aspect-[16/10] rounded-2xl border border-line bg-surface"
          fallback={<Gallery car={car} />}>
          <div className="pointer-events-none absolute left-3 top-3 flex max-w-[70%] flex-wrap gap-1.5">
            {chips.map((c) => (
              <span key={c} className="rounded-md bg-black/55 px-2 py-1 text-xs font-semibold text-fg backdrop-blur">{c}</span>
            ))}
          </div>
        </Car3DStage>
      ) : (
        <Gallery car={car} />
      )}
    </div>
  );
}
