/** A simple side-on sports car outline, used where there's no photo and in the hero. */
export function CarSilhouette({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 130" className={className} fill="none" aria-hidden>
      <path
        d="M14 92c0-9 5-15 15-17l58-12c18-4 33-13 49-24 13-9 27-14 44-15 30-1 58 2 84 9 17 4 31 12 44 23l9 8 37 5c18 3 30 9 34 20l2 9c1 6-3 11-9 11h-26M76 103H48c-17 0-34-1-34-11"
        stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"
      />
      <path d="M142 54c14-11 29-17 47-18 26-1 52 2 76 8l22 14H142Z" stroke="currentColor" strokeWidth="4" strokeLinejoin="round" />
      <path d="M212 37v21" stroke="currentColor" strokeWidth="4" />
      <path d="M146 103h146" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <circle cx="111" cy="101" r="22" stroke="currentColor" strokeWidth="5" />
      <circle cx="111" cy="101" r="8" fill="currentColor" />
      <circle cx="326" cy="101" r="22" stroke="currentColor" strokeWidth="5" />
      <circle cx="326" cy="101" r="8" fill="currentColor" />
    </svg>
  );
}
