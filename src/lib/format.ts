import type { Car, ListingType, SourcingRequest } from "./types";

export const TYPE_LABEL: Record<ListingType, string> = { sale: "For sale", hire: "For hire", sourcing: "Sourcing only" };

const gbp = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" });
const gbpWhole = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP", maximumFractionDigits: 0 });

/** Pence → "£1,234.56" (or "£1,235" when whole is true). */
export function money(pence: number | null | undefined, whole = false): string {
  if (pence == null) return "—";
  return (whole && pence % 100 === 0 ? gbpWhole : gbp).format(pence / 100);
}

/** "12.50" / "£12,500" typed by a person → pence, or null when empty/invalid. */
export function toPence(input: string): number | null {
  const cleaned = input.replace(/[£,\s]/g, "");
  if (cleaned === "") return null;
  const n = Number(cleaned);
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.round(n * 100);
}

/** Pence → plain pounds for an input box: 1250000 → "12500". */
export function toPounds(pence: number | null | undefined): string {
  if (pence == null) return "";
  return pence % 100 === 0 ? String(pence / 100) : (pence / 100).toFixed(2);
}

export function miles(n: number | null | undefined): string {
  return n == null ? "—" : `${n.toLocaleString("en-GB")} miles`;
}

export function date(iso: string | null | undefined): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export function carTitle(c: Pick<Car, "year" | "make" | "model" | "variant">): string {
  return [c.year, c.make, c.model, c.variant].filter(Boolean).join(" ");
}

/** Whole days between two yyyy-mm-dd dates, counting both ends (a same-day hire is 1 day). */
export function hireDays(start: string, end: string): number {
  const ms = new Date(end + "T00:00:00Z").getTime() - new Date(start + "T00:00:00Z").getTime();
  return Math.floor(ms / 86_400_000) + 1;
}

/** Estimated hire cost: whole weeks at the weekly rate (if set), the rest at the daily rate. */
export function hireEstimate(car: Pick<Car, "hire_daily_pence" | "hire_weekly_pence">, days: number): number | null {
  if (!car.hire_daily_pence || days < 1) return null;
  if (car.hire_weekly_pence) {
    const weeks = Math.floor(days / 7);
    const rest = days % 7;
    return weeks * car.hire_weekly_pence + Math.min(rest * car.hire_daily_pence, car.hire_weekly_pence);
  }
  return days * car.hire_daily_pence;
}

export type SourcingState = "awaiting_payment" | "active" | "expired" | "closed";

export function sourcingState(r: Pick<SourcingRequest, "closed" | "access_until">): SourcingState {
  if (r.closed) return "closed";
  if (!r.access_until) return "awaiting_payment";
  return new Date(r.access_until).getTime() > Date.now() ? "active" : "expired";
}

export function daysLeft(iso: string | null): number {
  if (!iso) return 0;
  return Math.max(0, Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000));
}

export function todayISO(): string {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
}
