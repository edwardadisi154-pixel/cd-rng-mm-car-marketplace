import { useEffect, useRef, useState, type ReactNode } from "react";
import { Loader2, Rotate3d } from "lucide-react";

/** How fast turntable videos play: 0.5 = half the speed they were recorded at. */
export const SPIN_VIDEO_SPEED = 0.5;

/**
 * A turntable video of the car, playing slowly on a continuous loop.
 * Clicking it calls onTap (the hire and showroom pages use that to open the ad).
 */
export function SpinVideo({ src, alt, className = "", onTap, children }: {
  src: string;
  alt: string;
  className?: string;
  onTap?: () => void;
  children?: ReactNode;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [aspect, setAspect] = useState<number | null>(null);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const slow = () => { v.defaultPlaybackRate = SPIN_VIDEO_SPEED; v.playbackRate = SPIN_VIDEO_SPEED; };
    slow();
    v.addEventListener("loadedmetadata", slow);
    v.addEventListener("play", slow);
    // Keep turning while it's on screen; rest the CPU while it isn't.
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) void v.play().catch(() => undefined); else v.pause(); });
    io.observe(v);
    return () => { io.disconnect(); v.removeEventListener("loadedmetadata", slow); v.removeEventListener("play", slow); };
  }, [src]);

  const Tag = onTap ? "button" : "div";
  return (
    <Tag {...(onTap ? { type: "button" as const, onClick: onTap, "aria-label": `View the ad for ${alt}` } : { role: "img", "aria-label": `${alt}, turning` })}
      // Take the video's own shape so the car is never cropped.
      style={aspect ? { aspectRatio: String(aspect) } : undefined}
      className={`relative block w-full overflow-hidden bg-black text-left ${onTap ? "cursor-pointer" : ""} ${className}`}>
      <video ref={ref} src={src} muted loop playsInline autoPlay preload="auto" disablePictureInPicture
        onCanPlay={() => setReady(true)} onError={() => setFailed(true)}
        onLoadedMetadata={(e) => { const v = e.currentTarget; if (v.videoWidth && v.videoHeight) setAspect(v.videoWidth / v.videoHeight); }}
        className="pointer-events-none absolute inset-0 size-full object-contain" />
      {failed ? (
        <span className="absolute inset-0 grid place-items-center p-6 text-center text-sm text-muted">
          This video won't play in this browser. Please upload it as an MP4 (H.264).
        </span>
      ) : !ready && (
        <span className="absolute inset-0 grid place-items-center text-muted"><Loader2 className="size-6 animate-spin" /></span>
      )}
      <span className="pointer-events-none absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-fg backdrop-blur">
        <Rotate3d className="size-3.5" /> 360°{onTap ? " · Click to view" : ""}
      </span>
      {children}
    </Tag>
  );
}
