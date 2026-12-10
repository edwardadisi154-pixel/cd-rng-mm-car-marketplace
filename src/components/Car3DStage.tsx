import { lazy, Suspense, type ReactNode } from "react";
import { Loader2, Move3d } from "lucide-react";
import { paintFor } from "../lib/paint";

// three.js is large, so it only loads on pages that show a 3D car.
const Car3D = lazy(() => import("./Car3D"));

/** The 3D car with a loading state, a hint, and an honest note that it's illustrative. */
export function Car3DStage({ colour, className = "", fallback, note = true, children }: {
  colour: string | null | undefined;
  className?: string;
  fallback?: ReactNode;
  note?: boolean;
  children?: ReactNode;
}) {
  return (
    <div className={`relative overflow-hidden ${className}`}>
      <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-accent/[0.07] to-transparent" />
      <Suspense fallback={<div className="grid size-full place-items-center text-dim"><Loader2 className="size-6 animate-spin" /></div>}>
        <Car3D paint={paintFor(colour)} className="size-full" fallback={fallback} />
      </Suspense>
      <span className="pointer-events-none absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-black/50 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-muted backdrop-blur">
        <Move3d className="size-3.5" /> Drag to rotate
      </span>
      {note && (
        <span className="pointer-events-none absolute bottom-3 right-3 hidden max-w-[60%] sm:block text-right text-[11px] text-dim">
          Illustrative 3D model in this car's colour, not the actual car. See photos for the real thing.
        </span>
      )}
      {children}
    </div>
  );
}
