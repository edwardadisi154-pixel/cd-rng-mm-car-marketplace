import { useMemo, useState } from "react";
import { Link } from "react-router";
import { supabase } from "../../lib/supabase";
import { unwrap, useAsync } from "../../lib/useAsync";
import type { Profile, SourcingRequest } from "../../lib/types";
import { date, sourcingState, type SourcingState } from "../../lib/format";
import { SourcingStateBadge } from "../../components/SourcingBits";
import { requirementSummary } from "../../lib/sourcing";
import { Empty, ErrorBox, Input, PageHeader, Select, Spinner } from "../../components/ui";

export type RequestWithCustomer = SourcingRequest & { profiles: Pick<Profile, "full_name" | "email" | "phone"> | null };

export default function AdminSourcing() {
  const list = useAsync(async () => {
    const [reqs, counts] = await Promise.all([
      supabase.from("sourcing_requests").select("*, profiles(full_name, email, phone)").order("created_at", { ascending: false }),
      supabase.rpc("request_match_counts"),
    ]);
    const c = new Map((unwrap(counts) as { request_id: string; matches: number }[]).map((r) => [r.request_id, r.matches]));
    return (unwrap(reqs) as RequestWithCustomer[]).map((r) => ({ ...r, matches: c.get(r.id) ?? 0 }));
  }, []);
  const [state, setState] = useState<"" | SourcingState>("");
  const [q, setQ] = useState("");

  const shown = useMemo(() => (list.data ?? []).filter((r) =>
    (!state || sourcingState(r) === state) &&
    (!q || `${r.profiles?.full_name} ${r.profiles?.email} ${r.payment_reference}`.toLowerCase().includes(q.toLowerCase()))), [list.data, state, q]);

  return (
    <>
      <PageHeader title="Sourcing customers" intro="Record payments to switch on access, and see how many cars each customer currently matches." />
      <div className="mb-4 grid gap-3 sm:grid-cols-2">
        <Input placeholder="Search name, email or payment reference" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search" />
        <Select value={state} onChange={(e) => setState(e.target.value as SourcingState | "")} aria-label="Status">
          <option value="">Any status</option><option value="awaiting_payment">Awaiting payment</option>
          <option value="active">Active</option><option value="expired">Expired</option><option value="closed">Closed</option>
        </Select>
      </div>
      {list.loading ? <Spinner /> : list.error ? <ErrorBox>{list.error}</ErrorBox> : shown.length === 0 ? <Empty title="No sourcing requests" /> : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-slate-500">
              <tr><th className="p-3 font-medium">Customer</th><th className="p-3 font-medium">Looking for</th><th className="p-3 font-medium">Ref</th><th className="p-3 font-medium">Status</th><th className="p-3 text-right font-medium">Matches</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {shown.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50">
                  <td className="p-3">
                    <Link to={`/admin/sourcing/${r.id}`} className="font-semibold hover:underline">{r.profiles?.full_name || r.profiles?.email || "—"}</Link>
                    <div className="text-xs text-slate-500">{date(r.created_at)}</div>
                  </td>
                  <td className="max-w-xs truncate p-3">{requirementSummary(r)}</td>
                  <td className="p-3 font-mono text-xs">{r.payment_reference}</td>
                  <td className="p-3"><SourcingStateBadge r={r} /></td>
                  <td className="p-3 text-right font-semibold">{r.matches}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
