import { useState } from "react";
import { Link, useParams } from "react-router";
import { ArrowLeft, Mail, Phone } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { unwrap, useAsync } from "../../lib/useAsync";
import { useSettings } from "../../lib/settings";
import type { Match } from "../../lib/types";
import { carTitle, date, daysLeft, money, sourcingState, toPence, toPounds } from "../../lib/format";
import { RequirementList, SourcingStateBadge } from "../../components/SourcingBits";
import { scoreTone } from "../../lib/sourcing";
import { AdminGuidanceCard, type GuidanceRow } from "../../components/AdminGuidanceCard";
import { CarPhoto } from "../../components/CarPhoto";
import { Badge, Button, Card, ErrorBox, Input, PageHeader, Spinner } from "../../components/ui";
import type { RequestWithCustomer } from "./AdminSourcing";

export default function AdminSourcingDetail() {
  const { id } = useParams();
  const { settings } = useSettings();
  const req = useAsync(async () => unwrap(await supabase.from("sourcing_requests").select("*, profiles(full_name, email, phone)").eq("id", id!).maybeSingle()) as RequestWithCustomer | null, [id]);
  const [minScore, setMinScore] = useState<number | null>(null);
  const cutoff = minScore ?? settings.match_threshold;
  const matches = useAsync(async () => unwrap(await supabase.rpc("request_matches", { p_request: id, p_min_score: cutoff })) as Match[], [id, cutoff]);
  const guidance = useAsync(async () => unwrap(await supabase.from("guidance_requests").select("*, profiles(full_name, email, phone)").eq("sourcing_request_id", id!).order("created_at", { ascending: false })) as GuidanceRow[], [id]);

  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (req.loading) return <Spinner />;
  if (req.error) return <ErrorBox>{req.error}</ErrorBox>;
  const r = req.data;
  if (!r) return <ErrorBox>Request not found.</ErrorBox>;
  const state = sourcingState(r);

  async function recordPayment() {
    setBusy(true); setError(null);
    const { error } = await supabase.rpc("record_sourcing_payment", { p_request: r!.id, p_amount_pence: toPence(amount) ?? settings.sourcing_fee_pence });
    setBusy(false);
    if (error) setError(error.message); else { setAmount(""); req.reload(); }
  }

  async function setClosed(closed: boolean) {
    setBusy(true); setError(null);
    const { error } = await supabase.from("sourcing_requests").update({ closed }).eq("id", r!.id);
    setBusy(false);
    if (error) setError(error.message); else req.reload();
  }

  return (
    <>
      <Link to="/admin/sourcing" className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-slate-600 hover:text-ink"><ArrowLeft className="size-4" />All sourcing customers</Link>
      <PageHeader title={r.profiles?.full_name || r.profiles?.email || "Customer"} actions={<SourcingStateBadge r={r} />} />

      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-6">
          <section>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-bold">Matching cars</h2>
              <label className="flex items-center gap-3 text-sm">
                Show from
                <input type="range" min={40} max={100} step={5} value={cutoff} onChange={(e) => setMinScore(Number(e.target.value))} className="accent-ink" />
                <span className="w-10 font-semibold">{cutoff}%</span>
              </label>
            </div>
            <p className="mb-3 text-sm text-slate-500">
              The customer sees cars at {settings.match_threshold}% or above{state !== "active" && " once their access is active"}. Lower the slider to see near-misses worth suggesting.
            </p>
            {matches.loading ? <Spinner /> : matches.error ? <ErrorBox>{matches.error}</ErrorBox> : (matches.data ?? []).length === 0 ? (
              <Card className="p-5 text-sm text-slate-500">No cars at {cutoff}% or above.</Card>
            ) : (
              <Card className="divide-y divide-slate-100">
                {matches.data!.map((m) => (
                  <Link key={m.car.id} to={`/admin/cars/${m.car.id}`} className="flex items-center gap-3 p-3 hover:bg-slate-50">
                    <CarPhoto src={m.car.photos[0]} alt={carTitle(m.car)} className="h-12 w-16 shrink-0 rounded-lg" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">{carTitle(m.car)}</p>
                      <p className="text-sm text-slate-500">{money(m.car.price_pence, true)} · {m.car.listing_type === "sourcing" ? "sourcing only" : "for sale"}{m.car.seller_type === "private" && " · private"}</p>
                    </div>
                    <Badge tone={m.score >= settings.match_threshold ? scoreTone(m.score) : "slate"}>{m.score}%</Badge>
                  </Link>
                ))}
              </Card>
            )}
          </section>

          {(guidance.data ?? []).length > 0 && (
            <section>
              <h2 className="mb-3 text-lg font-bold">Guided purchase</h2>
              <div className="space-y-3">{guidance.data!.map((g) => <AdminGuidanceCard key={g.id} g={g} onSaved={guidance.reload} showCustomer={false} />)}</div>
            </section>
          )}
        </div>

        <aside className="space-y-4">
          <Card className="space-y-1 p-5 text-sm">
            <h2 className="mb-2 font-bold">Customer</h2>
            {r.profiles?.email && <a href={`mailto:${r.profiles.email}`} className="flex items-center gap-2 hover:underline"><Mail className="size-4" />{r.profiles.email}</a>}
            {r.profiles?.phone && <a href={`tel:${r.profiles.phone.replace(/\s/g, "")}`} className="flex items-center gap-2 hover:underline"><Phone className="size-4" />{r.profiles.phone}</a>}
          </Card>

          <Card className="space-y-3 p-5 text-sm">
            <h2 className="font-bold">Payment & access</h2>
            <p>Reference: <span className="font-mono font-semibold">{r.payment_reference}</span></p>
            {r.paid_at && <p>Last paid {date(r.paid_at)} · {money(r.amount_paid_pence)}</p>}
            {r.access_until && <p>Access until {date(r.access_until)}{state === "active" && ` (${daysLeft(r.access_until)} days left)`}</p>}
            <div className="flex items-end gap-2 pt-1">
              <label className="flex-1">
                <span className="mb-1 block text-slate-600">Amount received £</span>
                <Input inputMode="decimal" placeholder={toPounds(settings.sourcing_fee_pence)} value={amount} onChange={(e) => setAmount(e.target.value)} />
              </label>
              <Button busy={busy} onClick={recordPayment}>{state === "active" ? `Extend ${settings.sourcing_days} days` : "Record payment"}</Button>
            </div>
            <p className="text-xs text-slate-500">
              {state === "active" ? `Adds ${settings.sourcing_days} days to the current end date.` : `Switches on ${settings.sourcing_days} days of access from today.`}
            </p>
            <Button variant="ghost" busy={busy} onClick={() => setClosed(!r.closed)} className="px-0">{r.closed ? "Reopen this search" : "Close this search"}</Button>
            {error && <ErrorBox>{error}</ErrorBox>}
          </Card>

          <Card className="p-5">
            <h2 className="mb-2 font-bold">Requirements</h2>
            <RequirementList r={r} />
          </Card>
        </aside>
      </div>
    </>
  );
}
