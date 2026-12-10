/** A small speedometer showing how well a car matches (0–100%). */
export function ScoreGauge({ score, size = 64 }: { score: number; size?: number }) {
  const r = 26;
  const arc = Math.PI * r; // half circle
  const filled = (Math.max(0, Math.min(100, score)) / 100) * arc;
  const angle = -90 + (score / 100) * 180;
  return (
    <div className="relative inline-flex flex-col items-center" style={{ width: size }} role="img" aria-label={`${score}% match`}>
      <svg viewBox="0 0 64 38" width={size} height={(size * 38) / 64} aria-hidden>
        <path d="M6 34a26 26 0 0 1 52 0" stroke="rgb(255 255 255 / 0.12)" strokeWidth="5" fill="none" strokeLinecap="round" />
        <path d="M6 34a26 26 0 0 1 52 0" stroke="var(--color-lime)" strokeWidth="5" fill="none" strokeLinecap="round"
          strokeDasharray={`${filled} ${arc}`} style={{ filter: "drop-shadow(0 0 4px rgb(198 255 0 / 0.6))" }} />
        <line x1="32" y1="34" x2="32" y2="17" stroke="#fff" strokeWidth="2" strokeLinecap="round" transform={`rotate(${angle} 32 34)`} />
        <circle cx="32" cy="34" r="3" fill="#fff" />
      </svg>
      <span className="headline mt-1 text-lg leading-none text-lime">{score}%</span>
      <span className="text-[9px] font-bold uppercase tracking-[0.2em] text-dim">match</span>
    </div>
  );
}
