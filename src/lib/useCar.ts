import { supabase } from "./supabase";
import type { Car } from "./types";
import { unwrap, useAsync } from "./useAsync";

export function useCar(id: string | undefined) {
  return useAsync(
    async () => (id ? (unwrap(await supabase.from("cars").select("*").eq("id", id).maybeSingle()) as Car | null) : null),
    [id],
  );
}
