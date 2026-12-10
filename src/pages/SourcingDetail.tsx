import { useState, type FormEvent } from "react";
import { Link, useParams } from "react-router";
import { ArrowLeft, Copy, Pencil } from "lucide-react";
import { supabase } from "../lib/supabase";
import { unwrap, useAsync } from "../lib/useAsync";
import { useAuth } from "../lib/auth";
import { useSettings } from "../lib/settings";
import type { Car, GuidanceRequest, Match, SourcingRequest } from "../lib/types";
import { carTitle, date, daysLeft, money, sourcingState } from "../lib/format";
import { CarCard, CarGrid } from "../components/CarCard";
import { FeatureList, Gallery, SpecTable } from "../components/CarSpecs";
import { RequirementList, SourcingStateBadge } from "../components/SourcingBits";
import { scoreTone } from "../lib/sourcing";
import { Modal } from "../components/Modal";
import { GuidanceCard } from "../components/GuidanceCard";
import { Badge, Button, Card, Empty, ErrorBox, Field, Spinner, Textarea } from "../components/ui";
import { Container } from "../components/Layout";
import NotFound from "./NotFound";

export default function SourcingDetail() {
  const { id } = useParams();
  const { session } = useAuth();
  const { settings } = useSettings();

  const req = useAsync(
    async () => unwrap(await supabase.from("sourcing_requests").select("*").eq("id", id!).maybeSingle()) as SourcingRequest | null,
    [id],
  );
  const state = req.data ? sourcingState(req.data) : null;
  const matches = useAsync(
    async () => (state === "active" ? (unwrap(await supabase.rpc("request_matches", { p_request: id })) as Match[]) : []),
    [id, state],
  );
  const guidance = useAsync(
    async () => unwrap(await supabase.from("guidance_requests").select("*").eq("sourcing_request_id", id!)
      .order("created_at", { ascending: false })) as GuidanceRequest[],
    [id],
  );

  const [viewing, setViewing] = useState<Match | null>(null);
  const [helpWith, setHelpWith] = useState<{ car: Car | null } | null>(null);

  if (req.loading) return <Spinner />;
  if (req.error) return <Container><ErrorBox>{req.error}</ErrorBox></Container>;
  const r = req.data;
  if (!r || r.user_id !== session?.user.id) return <NotFound what="sourcing request" />;

  const askedAbout = new Set((guidance.data ?? []).filter((g) => g.status !== "cancelled").map((g) => g.car_id));

  return (
    <Container>
      <Link to="/account" className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-slate-600 hover:text-ink">
        <ArrowLeft className="size-4" /> My account
      </Link>

      <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-6">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Your car search</h1>
            <SourcingStateBadge r={r} />
          </div>

          {state === "awaiting_payment" && <PaymentCard r={r} fee={settings.sourcing_fee_pence} days={settings.sourcing_days} instructions={settings.payment_instructions} renew={false} />}
          {state === "expired" && <PaymentCard r={r} fee={settings.sourcing_fee_pence} days={settings.sourcing_days} instructions={settings.payment_instructions} renew />}
          {state === "closed" && <Card className="p-5">This search is closed. Contact us if you'd like to reopen it.</Card>}

          {state === "active" && (
            <section>
              <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
                <div>
                  <h2 className="text-xl font-bold">Your matches</h2>
                  <p className="text-sm text-slate-600">
                    Cars that fit at least {settings.match_threshold}% of what you asked for. Access until {date(r.access_until)} ({daysLeft(r.access_until)} days).
                  </p>
                </div>
                <Button variant="outline" onClick={() => setHelpWith({ car: null })}>Ask for help buying</Button>
              </div>
              {matches.loading ? <Spinner label="Finding your matches…" /> : matches.error ? <ErrorBox>{matches.error}</ErrorBox> :
                (matches.data ?? []).length === 0 ? (
                  <Empty title="No matches yet">
                    Nothing fits {settings.match_threshold}% or more right now. New cars are checked against your list as soon as
                    they're added, so look back here soon. Widening your requirements can help too.
                  </Empty>
                ) : (
                  <CarGrid narrow>
                    {matches.data!.map((m) => (
                      <CarCard key={m.car.id} car={m.car}
                        badge={<Badge tone={scoreTone(m.score)}>{m.score}% match</Badge>}
                        footer={
                          <div className="flex gap-2">
                            <Button variant="outline" className="flex-1" onClick={() => setViewing(m)}>Details</Button>
                            <Button className="flex-1" disabled={askedAbout.has(m.car.id)} onClick={() => setHelpWith({ car: m.car })}>
                              {askedAbout.has(m.car.id) ? "Help requested" : "Help me buy"}
                            </Button>
                          </div>
                        }
                      />
                    ))}
                  </CarGrid>
                )}
            </section>
          )}

          {(guidance.data ?? []).length > 0 && (
            <section>
              <h2 className="mb-3 text-xl font-bold">Guided purchase</h2>
              <div className="space-y-3">{guidance.data!.map((g) => <GuidanceCard key={g.id} g={g} onChange={guidance.reload} />)}</div>
            </section>
          )}
        </div>

        <aside className="space-y-4">
          <Card className="p-5">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="font-bold">What you asked for</h2>
              <Link to={`/sourcing/${r.id}/edit`} className="inline-flex items-center gap-1 text-sm font-medium hover:underline"><Pencil className="size-3.5" />Edit</Link>
            </div>
            <RequirementList r={r} />
          </Card>
        </aside>
      </div>

      {viewing && (
        <Modal title={carTitle(viewing.car)} onClose={() => setViewing(null)} wide>
          <div className="space-y-5">
            <Gallery car={viewing.car} />
            <div className="flex flex-wrap items-center gap-3">
              <p className="text-2xl font-extrabold">{money(viewing.car.price_pence, true)}</p>
              <Badge tone={scoreTone(viewing.score)}>{viewing.score}% match</Badge>
            </div>
            <SpecTable car={viewing.car} />
            {viewing.car.description && <p className="whitespace-pre-line text-slate-700">{viewing.car.description}</p>}
            <FeatureList features={viewing.car.features} />
            {!askedAbout.has(viewing.car.id) && (
              <Button onClick={() => { setHelpWith({ car: viewing.car }); setViewing(null); }}>Help me buy this car</Button>
            )}
          </div>
        </Modal>
      )}

      {helpWith && (
        <GuidanceForm requestId={r.id} car={helpWith.car} onClose={() => setHelpWith(null)} onSent={() => { setHelpWith(null); guidance.reload(); }} />
      )}
    </Container>
  );
}

function PaymentCard({ r, fee, days, instructions, renew }: { r: SourcingRequest; fee: number; days: number; instructions: string; renew: boolean }) {
  const [copied, setCopied] = useState(false);
  return (
    <Card className="overflow-hidden">
      <div className="bg-brand-100 px-5 py-4">
        <h2 className="text-lg font-bold">{renew ? "Your access has ended" : "One step left: payment"}</h2>
        <p className="text-sm text-slate-700">
          {renew ? `Renew for another ${days} days to keep seeing matches.` : `Pay ${money(fee)} to unlock ${days} days of matched cars.`}
        </p>
      </div>
      <div className="space-y-4 p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <p className="text-sm text-slate-500">Amount</p>
            <p className="text-2xl font-extrabold">{money(fee)}</p>
          </div>
          <div>
            <p className="text-sm text-slate-500">Your payment reference</p>
            <p className="flex items-center gap-2 text-2xl font-extrabold tracking-wider">
              {r.payment_reference}
              <button type="button" aria-label="Copy reference" className="rounded p-1 text-slate-500 hover:bg-slate-100"
                onClick={() => { void navigator.clipboard.writeText(r.payment_reference); setCopied(true); }}>
                <Copy className="size-4" />
              </button>
              {copied && <span className="text-xs font-medium text-emerald-700">Copied</span>}
            </p>
          </div>
        </div>
        {instructions && <p className="whitespace-pre-line rounded-lg bg-slate-50 p-4 text-sm">{instructions}</p>}
        <p className="text-sm text-slate-600">Your matches appear here as soon as we've confirmed the payment.</p>
      </div>
    </Card>
  );
}

function GuidanceForm({ requestId, car, onClose, onSent }: { requestId: string; car: Car | null; onClose: () => void; onSent: () => void }) {
  const [message, setMessage] = useState(car ? `I'd like help buying the ${carTitle(car)}.` : "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setError(null);
    const { error } = await supabase.from("guidance_requests").insert({
      sourcing_request_id: requestId,
      car_id: car?.id ?? null,
      car_summary: car ? `${carTitle(car)} — ${money(car.price_pence, true)}` : null,
      message: message.trim() || null,
    });
    setBusy(false);
    if (error) setError(error.message); else onSent();
  }

  return (
    <Modal title={car ? "Help me buy this car" : "Ask for help buying"} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <p className="text-sm text-slate-600">
          We'll guide you every step of the way: vehicle checks and history, negotiating the price, inspection, paperwork
          and collection. We'll send you a fixed-fee quote first — nothing is charged until you accept it.
        </p>
        <Field label="Tell us what you need help with">
          <Textarea required value={message} onChange={(e) => setMessage(e.target.value)} />
        </Field>
        {error && <ErrorBox>{error}</ErrorBox>}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" busy={busy}>Request a quote</Button>
        </div>
      </form>
    </Modal>
  );
}
