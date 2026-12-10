import { useState } from "react";
import { supabase } from "../../lib/supabase";
import { unwrap, useAsync } from "../../lib/useAsync";
import { AdminGuidanceCard, type GuidanceRow } from "../../components/AdminGuidanceCard";
import { Empty, ErrorBox, PageHeader, Select, Spinner } from "../../components/ui";

export default function AdminGuidance() {
  const [filter, setFilter] = useState<"open" | "all">("open");
  const list = useAsync(async () => {
    let q = supabase.from("guidance_requests").select("*, profiles(full_name, email, phone)").order("created_at", { ascending: false });
    if (filter === "open") q = q.in("status", ["new", "quoted", "accepted", "in_progress"]);
    return unwrap(await q) as GuidanceRow[];
  }, [filter]);

  return (
    <>
      <PageHeader title="Guided purchase" intro="Customers asking for help buying a car. Set a fee and send the quote; they accept it from their account."
        actions={<Select value={filter} onChange={(e) => setFilter(e.target.value as "open" | "all")} className="w-40" aria-label="Show">
          <option value="open">Open</option><option value="all">All</option></Select>} />
      {list.loading ? <Spinner /> : list.error ? <ErrorBox>{list.error}</ErrorBox> : (list.data ?? []).length === 0 ? <Empty title="No requests" /> : (
        <div className="space-y-3">{list.data!.map((g) => <AdminGuidanceCard key={g.id} g={g} onSaved={list.reload} />)}</div>
      )}
    </>
  );
}
