import { supabase } from "./supabase";
import type { GuidanceRequest, SourcingRequest } from "./types";
import { money } from "./format";
import { unwrap, useAsync } from "./useAsync";

export function useMySourcing(userId: string | undefined) {
  return useAsync(async () => {
    if (!userId) return [] as SourcingRequest[];
    return unwrap(await supabase.from("sourcing_requests").select("*").eq("user_id", userId)
      .order("created_at", { ascending: false })) as SourcingRequest[];
  }, [userId]);
}

export function useMyGuidance(userId: string | undefined) {
  return useAsync(async () => {
    if (!userId) return [] as GuidanceRequest[];
    return unwrap(await supabase.from("guidance_requests").select("*").eq("user_id", userId)
      .order("created_at", { ascending: false })) as GuidanceRequest[];
  }, [userId]);
}

/** One-line summary of what the customer asked for. */
export function requirementSummary(r: SourcingRequest): string {
  const parts = [
    r.budget_min_pence ? `${money(r.budget_min_pence, true)}–${money(r.budget_max_pence, true)}` : `up to ${money(r.budget_max_pence, true)}`,
    r.makes.length ? r.makes.join("/") : null,
    r.models.length ? r.models.join("/") : null,
    r.body_types.length ? r.body_types.join("/") : null,
    r.fuel_types.length ? r.fuel_types.join("/") : null,
    r.transmissions.length ? r.transmissions.join("/") : null,
    r.min_year ? `${r.min_year} or newer` : null,
    r.max_mileage ? `under ${r.max_mileage.toLocaleString("en-GB")} miles` : null,
  ];
  return parts.filter(Boolean).join(" · ");
}

export function scoreTone(score: number): "green" | "blue" | "yellow" {
  return score >= 95 ? "green" : score >= 85 ? "blue" : "yellow";
}
