import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { Link, type LinkProps } from "react-router";
import { Loader2 } from "lucide-react";

type Variant = "primary" | "dark" | "outline" | "ghost" | "danger" | "inverse";

const variants: Record<Variant, string> = {
  primary: "bg-accent text-white hover:bg-accent-deep font-bold uppercase tracking-wide",
  dark: "bg-raised text-fg border border-line-strong hover:border-accent hover:text-accent font-bold uppercase tracking-wide",
  outline: "border border-line-strong bg-transparent text-fg hover:border-accent hover:text-accent font-semibold",
  ghost: "text-muted hover:bg-raised hover:text-fg font-medium",
  danger: "bg-red-600 text-white hover:bg-red-500 font-bold uppercase tracking-wide",
  inverse: "border border-white/25 text-white hover:border-accent hover:text-accent font-bold uppercase tracking-wide",
};

const base =
  "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm transition duration-200 disabled:opacity-40 disabled:pointer-events-none";

export function Button({
  variant = "primary", busy, className = "", children, ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; busy?: boolean }) {
  return (
    <button {...rest} disabled={rest.disabled || busy} className={`${base} ${variants[variant]} ${className}`}>
      {busy && <Loader2 className="size-4 animate-spin" />}
      {children}
    </button>
  );
}

export function ButtonLink({ variant = "primary", className = "", ...rest }: LinkProps & { variant?: Variant }) {
  return <Link {...rest} className={`${base} ${variants[variant]} ${className}`} />;
}

export function Field({ label, hint, children, className = "" }: { label: string; hint?: string; children: ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-dim">{hint}</span>}
    </label>
  );
}

const control =
  "w-full rounded-xl border border-line-strong bg-bg px-3.5 py-2.5 text-sm text-fg placeholder:text-dim transition focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25";

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`${control} ${props.className ?? ""}`} />;
}

export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={`${control} ${props.className ?? ""}`} />;
}

export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea rows={4} {...props} className={`${control} ${props.className ?? ""}`} />;
}

/** Pick any number of options as toggle chips. */
export function Chips({ options, value, onChange }: { options: string[]; value: string[]; onChange: (v: string[]) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => {
        const on = value.includes(o);
        return (
          <button
            key={o}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(on ? value.filter((v) => v !== o) : [...value, o])}
            className={`rounded-full border px-3.5 py-1.5 text-sm font-medium transition ${
              on ? "border-accent bg-accent text-white" : "border-line-strong bg-transparent text-muted hover:border-dim hover:text-fg"
            }`}
          >
            {o}
          </button>
        );
      })}
    </div>
  );
}

const tones = {
  slate: "bg-white/10 text-fg",
  green: "bg-accent text-white",
  yellow: "bg-amber-400/15 text-amber-300 ring-1 ring-amber-400/30",
  red: "bg-red-500/15 text-red-300 ring-1 ring-red-500/30",
  blue: "bg-sky-400/15 text-sky-300 ring-1 ring-sky-400/30",
};

export function Badge({ tone = "slate", children }: { tone?: keyof typeof tones; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider backdrop-blur ${tones[tone]}`}>
      {children}
    </span>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-2xl border border-line bg-surface ${className}`}>{children}</div>;
}

export function Spinner({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-dim" role="status">
      <Loader2 className="size-5 animate-spin text-accent" /> {label}
    </div>
  );
}

export function ErrorBox({ children }: { children: ReactNode }) {
  return <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200" role="alert">{children}</div>;
}

export function Notice({ children }: { children: ReactNode }) {
  return <div className="rounded-xl border border-accent/30 bg-accent/10 px-4 py-3 text-sm text-accent-soft" role="status">{children}</div>;
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-line-strong bg-surface px-6 py-14 text-center">
      <p className="headline text-2xl">{title}</p>
      {children && <div className="mt-2 text-sm text-muted">{children}</div>}
    </div>
  );
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.25em] text-accent">
      <span className="h-px w-6 bg-accent" />{children}
    </p>
  );
}

export function PageHeader({ title, intro, actions, eyebrow }: { title: string; intro?: ReactNode; actions?: ReactNode; eyebrow?: string }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && <div className="mb-3"><Eyebrow>{eyebrow}</Eyebrow></div>}
        <h1 className="headline text-4xl sm:text-5xl">{title}</h1>
        {intro && <p className="mt-3 max-w-2xl text-muted">{intro}</p>}
      </div>
      {actions}
    </div>
  );
}
