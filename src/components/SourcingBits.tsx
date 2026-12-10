import type { ReactNode } from "react";
import { Link } from "react-router";
import type { GuidanceStatus, SourcingRequest } from "../lib/types";
import { daysLeft, money, sourcingState, type SourcingState } from "../lib/format";
import { requirementSummary } from "../lib/sourcing";
import { Badge } from "./ui";

export function SourcingStateBadge({ r }: { r: Pick<SourcingRequest, "closed" | "access_until"> }) {
  const s = sourcingState(r);
  const map: Record<SourcingState, ReactNode> = {
    awaiting_payment: <Badge tone="yellow">Awaiting payment</Badge>,
    active: <Badge tone="green">Active · {daysLeft(r.access_until)} days left</Badge>,
    expired: <Badge tone="red">Expired</Badge>,
    closed: <Badge>Closed</Badge>,
  };
  return <>{map[s]}</>;
}

export function GuidanceStatusBadge({ status }: { status: GuidanceStatus }) {
  const map: Record<GuidanceStatus, ReactNode> = {
    new: <Badge tone="blue">Waiting for our quote</Badge>,
    quoted: <Badge tone="yellow">Quote ready</Badge>,
    accepted: <Badge tone="green">Accepted</Badge>,
    in_progress: <Badge tone="green">In progress</Badge>,
    completed: <Badge tone="green">Completed</Badge>,
    declined: <Badge tone="red">Declined</Badge>,
    cancelled: <Badge>Cancelled</Badge>,
  };
  return <>{map[status]}</>;
}

export function RequirementList({ r }: { r: SourcingRequest }) {
  const rows: [string, string | null][] = [
    ["Budget", r.budget_min_pence ? `${money(r.budget_min_pence, true)} – ${money(r.budget_max_pence, true)}` : `Up to ${money(r.budget_max_pence, true)}`],
    ["Makes", r.makes.join(", ") || null],
    ["Models", r.models.join(", ") || null],
    ["Body type", r.body_types.join(", ") || null],
    ["Fuel", r.fuel_types.join(", ") || null],
    ["Gearbox", r.transmissions.join(", ") || null],
    ["Year", r.min_year ? `${r.min_year} or newer` : null],
    ["Mileage", r.max_mileage ? `Up to ${r.max_mileage.toLocaleString("en-GB")} miles` : null],
    ["Seats", r.min_seats ? `At least ${r.min_seats}` : null],
    ["Must have", r.must_have_features.join(", ") || null],
    ["Location", r.location],
    ["Notes", r.notes],
  ];
  return (
    <dl className="divide-y divide-slate-100 text-sm">
      {rows.filter(([, v]) => v).map(([k, v]) => (
        <div key={k} className="grid grid-cols-[110px_1fr] gap-3 py-2">
          <dt className="text-slate-500">{k}</dt>
          <dd className="whitespace-pre-line font-medium">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export function RequestRow({ r, to }: { r: SourcingRequest; to: string }) {
  return (
    <Link to={to} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 hover:border-slate-300">
      <div className="min-w-0">
        <p className="truncate font-semibold">{requirementSummary(r)}</p>
        <p className="text-sm text-slate-500">Ref {r.payment_reference}</p>
      </div>
      <SourcingStateBadge r={r} />
    </Link>
  );
}

