import { Check } from "lucide-react";
import { useAuth } from "../lib/auth";
import { useSettings } from "../lib/settings";
import { useMySourcing } from "../lib/sourcing";
import { money } from "../lib/format";
import { RequestRow } from "../components/SourcingBits";
import { ButtonLink, Card } from "../components/ui";
import { Container } from "../components/Layout";

export default function Sourcing() {
  const { session } = useAuth();
  const { settings } = useSettings();
  const mine = useMySourcing(session?.user.id);
  const start = session ? "/sourcing/new" : `/signin?next=${encodeURIComponent("/sourcing/new")}`;

  return (
    <Container>
      <div className="grid items-start gap-10 lg:grid-cols-[1fr_380px]">
        <div>
          <p className="text-sm font-semibold uppercase tracking-widest text-brand-600">Car sourcing</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-5xl">Tell us the car you want. We'll find it.</h1>
          <p className="mt-4 max-w-2xl text-lg text-slate-600">
            Fill in your requirements once. Every car we have — our stock and private sales that are never advertised
            publicly — is scored against your list, and you only see the ones that fit at least {settings.match_threshold}%.
            New matches appear as cars come in, for {settings.sourcing_days} days.
          </p>

          <h2 className="mt-10 text-xl font-bold">How it works</h2>
          <ol className="mt-4 space-y-4">
            {[
              ["Fill in your requirements", "Budget, makes and models, body type, fuel, gearbox, year, mileage, seats and must-have features. Leave out anything you don't mind about."],
              [`Pay ${money(settings.sourcing_fee_pence)}`, `One payment, no subscription. Your access runs for ${settings.sourcing_days} days from when we receive it.`],
              ["See your matches", `Each car shows how well it fits you. Only cars at ${settings.match_threshold}% or above make the list — no wading through ads that don't fit.`],
              ["Want help buying? Ask us", "We'll guide you through every step: checks and history, negotiating the price, inspection, paperwork and collection. We quote a fixed fee first, and you decide."],
            ].map(([t, d], i) => (
              <li key={t} className="flex gap-4">
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-ink text-sm font-bold text-brand-400">{i + 1}</span>
                <div><p className="font-semibold">{t}</p><p className="text-slate-600">{d}</p></div>
              </li>
            ))}
          </ol>
        </div>

        <div className="space-y-4 lg:sticky lg:top-20">
          <Card className="overflow-hidden">
            <div className="bg-ink p-6 text-white">
              <p className="text-sm text-slate-300">Car sourcing pass</p>
              <p className="mt-1 text-4xl font-extrabold">{money(settings.sourcing_fee_pence)}</p>
              <p className="text-slate-300">for {settings.sourcing_days} days</p>
            </div>
            <ul className="space-y-2 p-6 text-sm">
              {[
                "Unlimited matched car ads",
                `Only cars that fit ${settings.match_threshold}%+`,
                "Includes private sales not listed publicly",
                "New matches as cars arrive",
                "Optional guided purchase, fixed fee",
              ].map((f) => <li key={f} className="flex gap-2"><Check className="size-4 shrink-0 text-emerald-600" />{f}</li>)}
            </ul>
            <div className="px-6 pb-6">
              <ButtonLink to={start} className="w-full py-3 text-base">Fill in my requirements</ButtonLink>
              <p className="mt-2 text-center text-xs text-slate-500">You'll pay after you've told us what you need.</p>
            </div>
          </Card>

          {session && (mine.data ?? []).length > 0 && (
            <div>
              <h2 className="mb-2 font-bold">Your requests</h2>
              <div className="space-y-2">{mine.data!.map((r) => <RequestRow key={r.id} r={r} to={`/sourcing/${r.id}`} />)}</div>
            </div>
          )}
        </div>
      </div>
    </Container>
  );
}
