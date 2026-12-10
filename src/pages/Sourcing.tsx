import { Check } from "lucide-react";
import { useAuth } from "../lib/auth";
import { useSettings } from "../lib/settings";
import { useMySourcing } from "../lib/sourcing";
import { money } from "../lib/format";
import { RequestRow } from "../components/SourcingBits";
import { ButtonLink, Card, Eyebrow } from "../components/ui";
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
          <Eyebrow>Car sourcing</Eyebrow>
          <h1 className="headline mt-4 text-5xl sm:text-7xl">Tell us the car.<br /><span className="text-accent text-glow">We'll find it.</span></h1>
          <p className="mt-4 max-w-2xl text-lg text-muted">
            Fill in your requirements once. Every car we have — our stock and private sales that are never advertised
            publicly — is scored against your list, and you only see the ones that fit at least {settings.match_threshold}%.
            New matches appear as cars come in, for {settings.sourcing_days} days.
          </p>

          <h2 className="headline mt-14 text-3xl">How it works</h2>
          <ol className="mt-4 space-y-4">
            {[
              ["Fill in your requirements", "Budget, makes and models, body type, fuel, gearbox, year, mileage, seats and must-have features. Leave out anything you don't mind about."],
              [`Pay ${money(settings.sourcing_fee_pence)}`, `One payment, no subscription. Your access runs for ${settings.sourcing_days} days from when we receive it.`],
              ["See your matches", `Each car shows how well it fits you. Only cars at ${settings.match_threshold}% or above make the list — no wading through ads that don't fit.`],
              ["Want help buying? Ask us", "We'll guide you through every step: checks and history, negotiating the price, inspection, paperwork and collection. We quote a fixed fee first, and you decide."],
            ].map(([t, d], i) => (
              <li key={t} className="flex gap-4">
                <span className="headline w-12 shrink-0 text-4xl text-accent">0{i + 1}</span>
                <div className="border-l border-line pl-5"><p className="text-lg font-bold">{t}</p><p className="mt-1 text-muted">{d}</p></div>
              </li>
            ))}
          </ol>
        </div>

        <div className="space-y-4 lg:sticky lg:top-20">
          <Card className="relative overflow-hidden border-accent/40 shadow-[0_30px_80px_-30px_rgb(59_130_246/0.4)]">
            <div className="absolute -right-16 -top-16 size-48 rounded-full bg-accent/20 blur-3xl" />
            <div className="relative border-b border-line p-6">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-dim">Sourcing pass</p>
              <p className="headline mt-2 text-7xl text-accent text-glow">{money(settings.sourcing_fee_pence)}</p>
              <p className="mt-1 font-semibold text-muted">for {settings.sourcing_days} days · one-off</p>
            </div>
            <ul className="space-y-2 p-6 text-sm">
              {[
                "Unlimited matched car ads",
                `Only cars that fit ${settings.match_threshold}%+`,
                "Includes private sales not listed publicly",
                "New matches as cars arrive",
                "Optional guided purchase, fixed fee",
              ].map((f) => <li key={f} className="flex gap-2"><Check className="size-4 shrink-0 text-accent" />{f}</li>)}
            </ul>
            <div className="px-6 pb-6">
              <ButtonLink to={start} className="w-full py-3 text-base">Fill in my requirements</ButtonLink>
              <p className="mt-2 text-center text-xs text-dim">You'll pay after you've told us what you need.</p>
            </div>
          </Card>

          {session && (mine.data ?? []).length > 0 && (
            <div>
              <h2 className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-dim">Your searches</h2>
              <div className="space-y-2">{mine.data!.map((r) => <RequestRow key={r.id} r={r} to={`/sourcing/${r.id}`} />)}</div>
            </div>
          )}
        </div>
      </div>
    </Container>
  );
}
