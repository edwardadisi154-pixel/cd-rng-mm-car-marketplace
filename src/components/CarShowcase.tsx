import { useState, type ReactNode } from "react";
import { Box, Image, Rotate3d } from "lucide-react";
import type { Car } from "../lib/types";
import { carTitle, miles } from "../lib/format";
import { Spin360 } from "./Spin360";
import { CarModel } from "./CarModel";
import { SpinVideo } from "./SpinVideo";
import { Gallery } from "./CarSpecs";

type View = "video" | "3d" | "spin" | "photos";

/** Car page header: the car's own 3D model and/or 360° spin when we have them, plus the photo gallery. */
export function CarShowcase({ car }: { car: Car }) {
  const views: View[] = [
    ...(car.spin_video_url ? ["video" as const] : []),
    ...(car.model_url ? ["3d" as const] : []),
    ...(car.spin_photos?.length > 1 ? ["spin" as const] : []),
    ...(car.photos.length > 0 || (!car.spin_video_url && !car.model_url && !(car.spin_photos?.length > 1)) ? ["photos" as const] : []),
  ];
  const [view, setView] = useState<View>(views[0]);
  if (views.length === 1 && views[0] === "photos") return <Gallery car={car} />;

  const chips = [
    String(car.year),
    car.listing_type !== "hire" && car.mileage != null ? miles(car.mileage) : null,
    car.fuel,
    car.transmission,
    car.engine_size ? `${car.engine_size} L` : null,
  ].filter(Boolean) as string[];
  const chipRow: ReactNode = (
    <div className="pointer-events-none absolute left-3 top-3 hidden max-w-[55%] flex-wrap gap-1.5 sm:flex">
      {chips.map((c) => (
        <span key={c} className="rounded-md bg-black/55 px-2 py-1 text-xs font-semibold text-fg backdrop-blur">{c}</span>
      ))}
    </div>
  );

  const LABEL: Record<View, [string, typeof Image]> = {
    video: ["360°", Rotate3d],
    "3d": ["3D model", Box],
    spin: ["360° photos", Rotate3d],
    photos: [`Photos${car.photos.length ? ` (${car.photos.length})` : ""}`, Image],
  };

  return (
    <div>
      {views.length > 1 && (
        <div className="mb-3 inline-flex gap-1 rounded-full border border-line bg-surface p-1" role="tablist" aria-label="View">
          {views.map((v) => {
            const [label, Icon] = LABEL[v];
            return (
              <button key={v} type="button" role="tab" aria-selected={view === v} onClick={() => setView(v)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider transition ${
                  view === v ? "bg-accent text-white" : "text-muted hover:text-fg"}`}>
                <Icon className="size-3.5" />{label}
              </button>
            );
          })}
        </div>
      )}
      {view === "video" && car.spin_video_url ? (
        <SpinVideo src={car.spin_video_url} alt={carTitle(car)} className="aspect-[16/10] rounded-2xl border border-line">{chipRow}</SpinVideo>
      ) : view === "3d" && car.model_url ? (
        <CarModel url={car.model_url} zoom className="aspect-[16/10] rounded-2xl border border-line" fallback={<Gallery car={car} />}>
          {chipRow}
        </CarModel>
      ) : view === "spin" ? (
        <Spin360 frames={car.spin_photos} alt={carTitle(car)} className="aspect-[16/10] rounded-2xl border border-line">{chipRow}</Spin360>
      ) : (
        <Gallery car={car} />
      )}
    </div>
  );
}
