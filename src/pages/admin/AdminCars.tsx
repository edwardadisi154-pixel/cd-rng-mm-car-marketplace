import { useMemo, useState } from "react";
import { Link } from "react-router";
import { Plus } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { unwrap, useAsync } from "../../lib/useAsync";
import type { Car, CarStatus, ListingType } from "../../lib/types";
import { carTitle, money, TYPE_LABEL } from "../../lib/format";
import { CarPhoto } from "../../components/CarPhoto";
import { Badge, ButtonLink, Empty, ErrorBox, Input, PageHeader, Select, Spinner } from "../../components/ui";

export default function AdminCars() {
  const cars = useAsync(async () => unwrap(await supabase.from("cars").select("*").order("created_at", { ascending: false })) as Car[], []);
  const [type, setType] = useState<"" | ListingType>("");
  const [status, setStatus] = useState<"" | CarStatus>("");
  const [q, setQ] = useState("");
  const [error, setError] = useState<string | null>(null);

  const shown = useMemo(() => (cars.data ?? []).filter((c) =>
    (!type || c.listing_type === type) && (!status || c.status === status) &&
    (!q || carTitle(c).toLowerCase().includes(q.toLowerCase()))), [cars.data, type, status, q]);

  async function changeStatus(c: Car, s: CarStatus) {
    setError(null);
    const { error } = await supabase.from("cars").update({ status: s }).eq("id", c.id);
    if (error) setError(error.message);
    else cars.setData((cars.data ?? []).map((x) => (x.id === c.id ? { ...x, status: s } : x)));
  }

  return (
    <>
      <PageHeader title="Cars" intro="Everything you list: for sale, for hire, and private cars offered only to sourcing customers."
        actions={<ButtonLink to="/admin/cars/new"><Plus className="size-4" />Add a car</ButtonLink>} />
      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <Input placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search cars" />
        <Select value={type} onChange={(e) => setType(e.target.value as ListingType | "")} aria-label="Listing type">
          <option value="">All types</option>
          {Object.entries(TYPE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </Select>
        <Select value={status} onChange={(e) => setStatus(e.target.value as CarStatus | "")} aria-label="Status">
          <option value="">Any status</option>
          {["available", "reserved", "sold", "hidden"].map((s) => <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>)}
        </Select>
      </div>
      {error && <div className="mb-3"><ErrorBox>{error}</ErrorBox></div>}
      {cars.loading ? <Spinner /> : cars.error ? <ErrorBox>{cars.error}</ErrorBox> : shown.length === 0 ? (
        <Empty title="No cars yet"><ButtonLink to="/admin/cars/new" className="mt-3">Add your first car</ButtonLink></Empty>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <ul className="divide-y divide-slate-100">
            {shown.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center gap-4 p-3 sm:flex-nowrap">
                <Link to={`/admin/cars/${c.id}`} className="flex min-w-0 flex-1 items-center gap-3">
                  <CarPhoto src={c.photos[0]} alt={carTitle(c)} className="h-14 w-20 shrink-0 rounded-lg" />
                  <div className="min-w-0">
                    <p className="truncate font-semibold hover:underline">{carTitle(c)}</p>
                    <p className="text-sm text-slate-500">
                      {c.listing_type === "hire" ? `${money(c.hire_daily_pence, true)}/day` : money(c.price_pence, true)}
                      {c.seller_type === "private" && " · private seller"}
                    </p>
                  </div>
                </Link>
                <Badge tone={c.listing_type === "sale" ? "blue" : c.listing_type === "hire" ? "green" : "yellow"}>{TYPE_LABEL[c.listing_type]}</Badge>
                <Select value={c.status} onChange={(e) => changeStatus(c, e.target.value as CarStatus)} className="w-32" aria-label={`Status of ${carTitle(c)}`}>
                  {["available", "reserved", "sold", "hidden"].map((s) => <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>)}
                </Select>
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}
