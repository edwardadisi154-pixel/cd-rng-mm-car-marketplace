import { Link } from "react-router";
import { supabase } from "../../lib/supabase";
import { useAsync } from "../../lib/useAsync";
import { Card, PageHeader } from "../../components/ui";

const head = (table: string) => supabase.from(table).select("id", { count: "exact", head: true });

async function n(query: PromiseLike<{ count: number | null; error: { message: string } | null }>) {
  const { count, error } = await query;
  if (error) throw new Error(error.message);
  return count ?? 0;
}

export default function AdminDashboard() {
  const stats = useAsync(async () => {
    const nowIso = new Date().toISOString();
    const [forSale, forHire, privateCars, enquiries, bookings, unpaid, active, guidance] = await Promise.all([
      n(head("cars").eq("listing_type", "sale").eq("status", "available")),
      n(head("cars").eq("listing_type", "hire").eq("status", "available")),
      n(head("cars").eq("listing_type", "sourcing").eq("status", "available")),
      n(head("enquiries").eq("status", "new")),
      n(head("hire_bookings").eq("status", "requested")),
      n(head("sourcing_requests").is("access_until", null).eq("closed", false)),
      n(head("sourcing_requests").gt("access_until", nowIso).eq("closed", false)),
      n(head("guidance_requests").in("status", ["new", "accepted"])),
    ]);
    return { forSale, forHire, privateCars, enquiries, bookings, unpaid, active, guidance };
  }, []);

  const s = stats.data;
  const tiles: { label: string; value: number | undefined; to: string; urgent?: boolean }[] = [
    { label: "New enquiries", value: s?.enquiries, to: "/admin/enquiries", urgent: true },
    { label: "Hire requests to answer", value: s?.bookings, to: "/admin/bookings", urgent: true },
    { label: "Sourcing awaiting payment", value: s?.unpaid, to: "/admin/sourcing", urgent: true },
    { label: "Guided purchases to action", value: s?.guidance, to: "/admin/guidance", urgent: true },
    { label: "Cars for sale", value: s?.forSale, to: "/admin/cars" },
    { label: "Cars for hire", value: s?.forHire, to: "/admin/cars" },
    { label: "Private / sourcing-only cars", value: s?.privateCars, to: "/admin/cars" },
    { label: "Active sourcing customers", value: s?.active, to: "/admin/sourcing" },
  ];

  return (
    <>
      <PageHeader title="Overview" />
      {stats.error && <p className="mb-4 text-sm text-red-700">{stats.error}</p>}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {tiles.map((t) => (
          <Link key={t.label} to={t.to}>
            <Card className={`p-5 transition hover:shadow-md ${t.urgent && t.value ? "border-brand-400 bg-brand-50" : ""}`}>
              <p className="text-sm text-slate-600">{t.label}</p>
              <p className="mt-1 text-3xl font-extrabold">{t.value ?? "–"}</p>
            </Card>
          </Link>
        ))}
      </div>
    </>
  );
}
