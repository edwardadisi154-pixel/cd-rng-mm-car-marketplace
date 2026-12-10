import { supabase } from "./supabase";
import type { Settings } from "./types";
import { unwrap, useAsync } from "./useAsync";

export const DEFAULT_SETTINGS: Settings = {
  id: 1,
  sourcing_fee_pence: 599,
  sourcing_days: 30,
  match_threshold: 80,
  payment_instructions: "",
  contact_email: null,
  contact_phone: null,
};

export function useSettings() {
  const q = useAsync(
    async () => unwrap(await supabase.from("settings").select("*").eq("id", 1).maybeSingle()) as Settings | null,
    [],
  );
  return { ...q, settings: q.data ?? DEFAULT_SETTINGS };
}
