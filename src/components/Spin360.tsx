import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { Loader2, Rotate3d } from "lucide-react";

/**
 * A 360° view of the real car built from photos taken while walking round it.
 * Drag (or swipe, or use the arrow keys) to turn it; it turns slowly on its own until someone touches it.
 */
export function Spin360({ frames, alt, className = "", onTap, children }: {
  frames: string[];
  /** Called on a click or tap that wasn't a drag. */
  onTap?: () => void;
  alt: string;
  className?: string;
  children?: ReactNode;
}) {
  const n = frames.length;
  const box = useRef<HTMLDivElement>(null);
  const [frame, setFrame] = useState(0);
  const [loaded, setLoaded] = useState(0);
  const [touched, setTouched] = useState(false);
  const drag = useRef<{ x: number; frame: number; moved: boolean } | null>(null);
  const idleTimer = useRef<number | undefined>(undefined);
  const ready = loaded >= n;
  const shown = n ? frame % n : 0; // the frame list can change under us (admin preview)

  // Download and decode every frame up front so turning the car never waits on the network.
  const imgs = useRef<HTMLImageElement[]>([]);
  useEffect(() => {
    let alive = true;
    setLoaded(0);
    imgs.current = frames.map((src) => {
      const img = new Image();
      img.src = src;
      img.decode().catch(() => undefined).then(() => { if (alive) setLoaded((l) => l + 1); });
      return img;
    });
    return () => { alive = false; };
  }, [frames]);

  // Paint the current frame, cropped to fill the box like object-cover.
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = canvas.current, host = box.current;
    if (!cv || !host) return;
    const draw = () => {
      const img = imgs.current[shown];
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = host.clientWidth, h = host.clientHeight;
      if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
        cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      }
      if (!img?.complete || !img.naturalWidth) return; // keep the last good frame
      const ctx = cv.getContext("2d")!;
      const scale = Math.max(cv.width / img.naturalWidth, cv.height / img.naturalHeight);
      const dw = img.naturalWidth * scale, dh = img.naturalHeight * scale;
      ctx.drawImage(img, (cv.width - dw) / 2, (cv.height - dh) / 2, dw, dh);
    };
    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(host);
    return () => ro.disconnect();
  }, [shown, loaded]);

  // Gentle turn on its own until the visitor takes over, while it's on screen.
  useEffect(() => {
    if (!ready || touched || n < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let visible = true;
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
    if (box.current) io.observe(box.current);
    const step = Math.max(60, Math.round(5000 / n)); // about 5 seconds a turn
    const t = window.setInterval(() => { if (visible) setFrame((f) => (f + 1) % n); }, step);
    return () => { window.clearInterval(t); io.disconnect(); };
  }, [ready, touched, n]);

  useEffect(() => () => window.clearTimeout(idleTimer.current), []);

  const takeOver = () => {
    setTouched(true);
    window.clearTimeout(idleTimer.current);
    idleTimer.current = window.setTimeout(() => setTouched(false), 4000);
  };

  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    if (n < 2 && !onTap) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, frame: shown, moved: false };
    takeOver();
  };
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!drag.current || !box.current) return;
    if (Math.abs(e.clientX - drag.current.x) > 6) drag.current.moved = true;
    // Dragging across the whole width turns the car about once.
    const perFrame = box.current.clientWidth / n;
    const moved = Math.round((e.clientX - drag.current.x) / perFrame);
    setFrame((((drag.current.frame - moved) % n) + n) % n);
    takeOver();
  };
  const onUp = () => {
    if (drag.current && !drag.current.moved) onTap?.();
    drag.current = null;
  };
  const onCancel = () => { drag.current = null; };

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (onTap && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); onTap(); return; }
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    takeOver();
    setFrame((f) => (f + (e.key === "ArrowRight" ? 1 : -1) + n) % n);
  };

  return (
    <div ref={box} tabIndex={0} role="img" aria-label={`${alt}, 360° view. Drag or use the arrow keys to turn it.`}
      onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onCancel} onKeyDown={onKey}
      className={`relative cursor-grab touch-pan-y select-none overflow-hidden bg-raised outline-none focus-visible:ring-2 focus-visible:ring-accent active:cursor-grabbing ${className}`}>
      <canvas ref={canvas} className="pointer-events-none absolute inset-0 size-full" />

      {!ready && (
        <div className="absolute inset-0 grid place-items-center bg-black/40 text-sm font-semibold text-fg">
          <span className="inline-flex items-center gap-2 rounded-full bg-black/60 px-3 py-1.5 backdrop-blur">
            <Loader2 className="size-4 animate-spin" /> Loading 360° view… {Math.round((loaded / n) * 100)}%
          </span>
        </div>
      )}

      <span className="pointer-events-none absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-fg backdrop-blur">
        <Rotate3d className="size-3.5" /> 360° · Drag to turn{onTap ? " · Click to view" : ""}
      </span>
      {children}
    </div>
  );
}
