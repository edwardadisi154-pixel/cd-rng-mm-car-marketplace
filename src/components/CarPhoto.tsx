import { CarSilhouette } from "./CarSilhouette";

export function CarPhoto({ src, alt, className = "" }: { src?: string; alt: string; className?: string }) {
  if (!src) {
    return (
      <div className={`relative flex items-center justify-center overflow-hidden bg-gradient-to-br from-raised to-bg ${className}`} aria-label={`${alt} (no photo)`} role="img">
        <div className="bg-grid absolute inset-0" />
        <CarSilhouette className="relative w-3/4 max-w-xs text-white/10" />
      </div>
    );
  }
  return <img src={src} alt={alt} loading="lazy" className={`object-cover ${className}`} />;
}
