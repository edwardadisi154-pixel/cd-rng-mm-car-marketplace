import { useState, type FormEvent } from "react";
import { Link, useParams } from "react-router";
import { ArrowLeft, Search } from "lucide-react";
import { supabase } from "../lib/supabase";
import { useCar } from "../lib/useCar";
import { useAuth } from "../lib/auth";
import { carTitle, money } from "../lib/format";
import { FeatureList, SpecTable } from "../components/CarSpecs";
import { CarShowcase } from "../components/CarShowcase";
import { Badge, Button, ButtonLink, Card, ErrorBox, Field, Input, Notice, Spinner, Textarea } from "../components/ui";
import { Container } from "../components/Layout";
import NotFound from "./NotFound";

export default function SaleDetail() {
  const { id } = useParams();
  const car = useCar(id);

  if (car.loading) return <Spinner />;
  if (car.error) return <Container><ErrorBox>{car.error}</ErrorBox></Container>;
  const c = car.data;
  if (!c || c.listing_type !== "sale") return <NotFound what="car" />;

  return (
    <Container>
      <Link to="/buy" className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-fg">
        <ArrowLeft className="size-4" /> All cars for sale
      </Link>
      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <CarShowcase car={c} />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              {c.status === "reserved" && <Badge tone="yellow">Reserved</Badge>}
              {c.status === "sold" && <Badge tone="red">Sold</Badge>}
              {c.seller_type === "private" && <Badge>Private sale</Badge>}
            </div>
            <p className="mt-3 text-xs font-bold uppercase tracking-[0.2em] text-dim">{c.year} · {c.make}</p>
            <h1 className="headline mt-1 text-5xl sm:text-6xl">{c.model}{c.variant && <span className="text-muted"> {c.variant}</span>}</h1>
            <p className="headline mt-3 text-5xl text-accent text-glow">{money(c.price_pence, true)}</p>
          </div>
          <SpecTable car={c} />
          {c.description && (
            <section>
              <h2 className="headline mb-3 text-2xl">About this car</h2>
              <p className="whitespace-pre-line text-muted">{c.description}</p>
            </section>
          )}
          {c.features.length > 0 && (
            <section>
              <h2 className="headline mb-3 text-2xl">Features</h2>
              <FeatureList features={c.features} />
            </section>
          )}
        </div>
        <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          {c.status === "sold" ? (
            <Card className="p-5">
              <p className="font-semibold">This car has been sold.</p>
              <ButtonLink to="/sourcing" className="mt-4 w-full"><Search className="size-4" />Find me one like it</ButtonLink>
            </Card>
          ) : (
            <EnquiryForm carId={c.id} title={carTitle(c)} />
          )}
          <Card className="p-5 text-sm text-muted">
            <p className="font-semibold text-fg">Not quite right?</p>
            <p className="mt-1">Tell us what you're after and we'll match you to cars that fit — including ones that aren't listed publicly.</p>
            <Link to="/sourcing" className="mt-3 inline-block font-semibold text-fg hover:underline">Try car sourcing →</Link>
          </Card>
        </aside>
      </div>
    </Container>
  );
}

function EnquiryForm({ carId, title }: { carId: string; title: string }) {
  const { session, profile } = useAuth();
  const [name, setName] = useState(profile?.full_name ?? "");
  const [email, setEmail] = useState(session?.user.email ?? "");
  const [phone, setPhone] = useState(profile?.phone ?? "");
  const [message, setMessage] = useState(`Hi, I'm interested in the ${title}. Is it still available, and when could I view it?`);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setError(null);
    const { error } = await supabase.from("enquiries").insert({
      car_id: carId, name: name.trim(), email: email.trim(), phone: phone.trim() || null, message: message.trim() || null,
    });
    setBusy(false);
    if (error) setError(error.message); else setSent(true);
  }

  if (sent) return <Card className="p-5"><Notice>Thanks — your message has been sent. We'll be in touch shortly.</Notice></Card>;

  return (
    <Card className="p-5">
      <h2 className="headline text-3xl">Ask about this car</h2>
      <form onSubmit={submit} className="mt-4 space-y-3">
        <Field label="Your name"><Input required value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" /></Field>
        <Field label="Email"><Input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></Field>
        <Field label="Phone (optional)"><Input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" /></Field>
        <Field label="Message"><Textarea value={message} onChange={(e) => setMessage(e.target.value)} /></Field>
        {error && <ErrorBox>{error}</ErrorBox>}
        <Button type="submit" busy={busy} className="w-full">Send enquiry</Button>
      </form>
    </Card>
  );
}
