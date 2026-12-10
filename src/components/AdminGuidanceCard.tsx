import { useState } from "react";
import { Link } from "react-router";
import { Mail, Phone } from "lucide-react";
import { supabase } from "../lib/supabase";
import type { GuidanceRequest, GuidanceStatus, Profile } from "../lib/types";
import { date, money, toPence, toPounds } from "../lib/format";
import { GuidanceStatusBadge } from "./SourcingBits";
import { Button, Card, ErrorBox, Field, Input, Select, Textarea } from "./ui";

export type GuidanceRow = GuidanceRequest & { profiles: Pick<Profile, "full_name" | "email" | "phone"> | null };

const STATUSES: [GuidanceStatus, string][] = [
  ["new", "New"], ["quoted", "Quoted"], ["accepted", "Accepted by customer"], ["in_progress", "In progress"],
  ["completed", "Completed"], ["declined", "Declined by us"], ["cancelled", "Cancelled"],
];

export function AdminGuidanceCard({ g, onSaved, showCustomer = true }: { g: GuidanceRow; onSaved: () => void; showCustomer?: boolean }) {
  const [fee, setFee] = useState(toPounds(g.fee_pence));
  const [status, setStatus] = useState<GuidanceStatus>(g.status);
  const [notes, setNotes] = useState(g.admin_notes ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save(next?: GuidanceStatus) {
    const s = next ?? status;
    const pence = toPence(fee);
    if (s === "quoted" && pence == null) { setError("Enter the fee before sending the quote."); return; }
    setBusy(true); setError(null);
    const { error } = await supabase.from("guidance_requests").update({ status: s, fee_pence: pence, admin_notes: notes.trim() || null }).eq("id", g.id);
    setBusy(false);
    if (error) setError(error.message); else { setStatus(s); onSaved(); }
  }

  return (
    <Card className={`p-4 ${g.status === "new" || g.status === "accepted" ? "border-brand-400" : ""}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-semibold">
            {g.car_id ? <Link to={`/admin/cars/${g.car_id}`} className="hover:underline">{g.car_summary}</Link> : (g.car_summary ?? "General help buying a car")}
          </p>
          {showCustomer && g.profiles && (
            <p className="flex flex-wrap gap-x-4 text-sm text-slate-600">
              {g.sourcing_request_id ? <Link to={`/admin/sourcing/${g.sourcing_request_id}`} className="font-medium hover:underline">{g.profiles.full_name || "Customer"}</Link> : <span>{g.profiles.full_name}</span>}
              {g.profiles.email && <a href={`mailto:${g.profiles.email}`} className="inline-flex items-center gap-1 hover:underline"><Mail className="size-3.5" />{g.profiles.email}</a>}
              {g.profiles.phone && <a href={`tel:${g.profiles.phone.replace(/\s/g, "")}`} className="inline-flex items-center gap-1 hover:underline"><Phone className="size-3.5" />{g.profiles.phone}</a>}
            </p>
          )}
          <p className="text-xs text-slate-500">Requested {date(g.created_at)}{g.fee_pence != null && ` · fee ${money(g.fee_pence)}`}</p>
        </div>
        <GuidanceStatusBadge status={g.status} />
      </div>
      {g.message && <p className="mt-3 whitespace-pre-line rounded-lg bg-slate-50 p-3 text-sm">{g.message}</p>}
      <div className="mt-4 grid gap-3 sm:grid-cols-[140px_1fr]">
        <Field label="Fee £"><Input inputMode="decimal" value={fee} onChange={(e) => setFee(e.target.value)} /></Field>
        <Field label="Status">
          <Select value={status} onChange={(e) => setStatus(e.target.value as GuidanceStatus)}>
            {STATUSES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </Select>
        </Field>
      </div>
      <Field label="Private notes" className="mt-3"><Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
      {error && <div className="mt-3"><ErrorBox>{error}</ErrorBox></div>}
      <div className="mt-3 flex flex-wrap gap-2">
        {g.status === "new" && <Button busy={busy} onClick={() => save("quoted")}>Send quote to customer</Button>}
        <Button variant={g.status === "new" ? "outline" : "primary"} busy={busy} onClick={() => save()}>Save</Button>
      </div>
    </Card>
  );
}
