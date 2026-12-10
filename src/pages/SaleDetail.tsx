import { useState, type FormEvent } from "react";
import { Link, useParams } from "react-router";
import { ArrowLeft, Search } from "lucide-react";
import { supabase } from "../lib/supabase";
import { useCar } from "../lib/useCar";
import { useAuth } from "../lib/auth";
import { carTitle, money } from "../lib/format";
import { FeatureList, Gallery, SpecTable } from "../components/CarSpecs";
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
      <Link to="/buy" className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-slate-600 hover:text-ink">
        <ArrowLeft className="size-4" /> All cars for sale
      </Link>
      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <Gallery car={c} />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              {c.status === "reserved" && <Badge tone="yellow">Reserved</Badge>}
              {c.status === "sold" && <Badge tone="red">Sold</Badge>}
              {c.seller_type === "private" && <Badge>Private sale</Badge>}
            </div>
            <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">{carTitle(c)}</h1>
            <p className="mt-1 text-3xl font-extrabold">{money(c.price_pence, true)}</p>
          </div>
          <SpecTable car={c} />
          {c.description && (
            <section>
              <h2 className="mb-2 text-lg font-bold">About this car</h2>
              <p className="whitespace-pre-line text-slate-700">{c.description}</p>
            </section>
          )}
          {c.features.length > 0 && (
            <section>
              <h2 className="mb-3 text-lg font-bold">Features</h2>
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
          <Card className="p-5 text-sm text-slate-600">
            <p className="font-semibold text-ink">Not quite right?</p>
            <p className="mt-1">Tell us what you're after and we'll match you to cars that fit — including ones that aren't listed publicly.</p>
            <Link to="/sourcing" className="mt-3 inline-block font-semibold text-ink hover:underline">Try car sourcing →</Link>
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
      <h2 className="text-lg font-bold">Ask about this car</h2>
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
