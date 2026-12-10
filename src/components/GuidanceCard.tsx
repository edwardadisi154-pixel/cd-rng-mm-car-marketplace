import { useState } from "react";
import { supabase } from "../lib/supabase";
import type { GuidanceRequest } from "../lib/types";
import { date, money } from "../lib/format";
import { GuidanceStatusBadge } from "./SourcingBits";
import { Button, Card, ErrorBox, Notice } from "./ui";

export function GuidanceCard({ g, onChange }: { g: GuidanceRequest; onChange: () => void }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function setStatus(status: "accepted" | "cancelled") {
    setBusy(status); setError(null);
    const { error } = await supabase.from("guidance_requests").update({ status }).eq("id", g.id);
    setBusy(null);
    if (error) setError(error.message); else onChange();
  }

  return (
    <Card className="p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-semibold">{g.car_summary ?? "General help buying a car"}</p>
          <p className="text-xs text-slate-500">Requested {date(g.created_at)}</p>
        </div>
        <GuidanceStatusBadge status={g.status} />
      </div>
      {g.message && <p className="mt-2 whitespace-pre-line text-sm text-slate-700">{g.message}</p>}
      {g.status === "quoted" && (
        <div className="mt-3 rounded-lg bg-brand-50 p-3">
          <p className="text-sm">Our fixed fee for guiding this purchase: <strong className="text-lg">{money(g.fee_pence)}</strong></p>
          <div className="mt-3 flex gap-2">
            <Button busy={busy === "accepted"} onClick={() => setStatus("accepted")}>Accept quote</Button>
            <Button variant="ghost" busy={busy === "cancelled"} onClick={() => setStatus("cancelled")}>No thanks</Button>
          </div>
        </div>
      )}
      {g.status === "accepted" && <Notice>Thanks — we'll be in touch to arrange payment of {money(g.fee_pence)} and get started.</Notice>}
      {g.status === "new" && (
        <button type="button" className="mt-2 text-sm text-slate-500 hover:underline" onClick={() => setStatus("cancelled")}>Cancel this request</button>
      )}
      {error && <div className="mt-2"><ErrorBox>{error}</ErrorBox></div>}
    </Card>
  );
}
