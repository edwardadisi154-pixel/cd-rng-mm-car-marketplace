import { useState } from "react";
import { Link } from "react-router";
import { Mail, Phone } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { unwrap, useAsync } from "../../lib/useAsync";
import type { Car, Enquiry } from "../../lib/types";
import { carTitle, date } from "../../lib/format";
import { Card, Empty, ErrorBox, PageHeader, Select, Spinner } from "../../components/ui";

type Row = Enquiry & { cars: Pick<Car, "id" | "year" | "make" | "model" | "variant"> | null };

export default function AdminEnquiries() {
  const [filter, setFilter] = useState<"open" | "all">("open");
  const list = useAsync(async () => {
    let q = supabase.from("enquiries").select("*, cars(id, year, make, model, variant)").order("created_at", { ascending: false });
    if (filter === "open") q = q.neq("status", "closed");
    return unwrap(await q) as Row[];
  }, [filter]);
  const [error, setError] = useState<string | null>(null);

  async function setStatus(e: Row, status: Enquiry["status"]) {
    const { error } = await supabase.from("enquiries").update({ status }).eq("id", e.id);
    if (error) setError(error.message);
    else list.setData((list.data ?? []).map((x) => (x.id === e.id ? { ...x, status } : x)));
  }

  return (
    <>
      <PageHeader title="Enquiries" intro="Questions about cars for sale."
        actions={<Select value={filter} onChange={(e) => setFilter(e.target.value as "open" | "all")} className="w-40" aria-label="Show">
          <option value="open">Open</option><option value="all">All</option></Select>} />
      {error && <div className="mb-3"><ErrorBox>{error}</ErrorBox></div>}
      {list.loading ? <Spinner /> : list.error ? <ErrorBox>{list.error}</ErrorBox> : (list.data ?? []).length === 0 ? (
        <Empty title="No enquiries" />
      ) : (
        <div className="space-y-3">
          {list.data!.map((e) => (
            <Card key={e.id} className={`p-4 ${e.status === "new" ? "border-brand-400" : ""}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">{e.name}</p>
                  <p className="flex flex-wrap gap-x-4 text-sm text-slate-600">
                    <a href={`mailto:${e.email}`} className="inline-flex items-center gap-1 hover:underline"><Mail className="size-3.5" />{e.email}</a>
                    {e.phone && <a href={`tel:${e.phone.replace(/\s/g, "")}`} className="inline-flex items-center gap-1 hover:underline"><Phone className="size-3.5" />{e.phone}</a>}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {date(e.created_at)} · {e.cars ? <Link to={`/admin/cars/${e.cars.id}`} className="hover:underline">{carTitle(e.cars)}</Link> : "car removed"}
                  </p>
                </div>
                <Select value={e.status} onChange={(ev) => setStatus(e, ev.target.value as Enquiry["status"])} className="w-36" aria-label="Status">
                  <option value="new">New</option><option value="contacted">Contacted</option><option value="closed">Closed</option>
                </Select>
              </div>
              {e.message && <p className="mt-3 whitespace-pre-line text-sm">{e.message}</p>}
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
