import { lazy, Suspense, type ReactNode } from "react";
import { Box, Loader2 } from "lucide-react";

// three.js is large, so it only loads on pages that show a 3D model.
const ModelViewer = lazy(() => import("./ModelViewer"));

/** A car's own 3D model with a loading state and a "drag to turn" hint. */
export function CarModel({ url, className = "", zoom = false, onTap, fallback, children }: {
  url: string;
  className?: string;
  zoom?: boolean;
  onTap?: () => void;
  fallback?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className={`relative overflow-hidden bg-gradient-to-b from-raised to-bg ${className}`}>
      <Suspense fallback={<div className="grid size-full place-items-center text-dim"><Loader2 className="size-6 animate-spin" /></div>}>
        <ModelViewer url={url} zoom={zoom} onTap={onTap} fallback={fallback} className="size-full" />
      </Suspense>
      <span className="pointer-events-none absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-fg backdrop-blur">
        <Box className="size-3.5" /> 3D · Drag to turn{zoom ? " · Scroll / pinch to zoom" : ""}{onTap ? " · Click to view" : ""}
      </span>
      {children}
    </div>
  );
}
