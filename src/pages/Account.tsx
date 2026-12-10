import { useState, type FormEvent } from "react";
import { supabase } from "../lib/supabase";
import { useAuth } from "../lib/auth";
import { useMyGuidance, useMySourcing } from "../lib/sourcing";
import { RequestRow } from "../components/SourcingBits";
import { GuidanceCard } from "../components/GuidanceCard";
import { Button, ButtonLink, Card, Empty, ErrorBox, Field, Input, Notice, PageHeader, Spinner } from "../components/ui";
import { Container } from "../components/Layout";

export default function Account() {
  const { session, profile } = useAuth();
  const uid = session?.user.id;
  const sourcing = useMySourcing(uid);
  const guidance = useMyGuidance(uid);

  return (
    <Container>
      <PageHeader title="My account" intro={session?.user.email} />
      <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
        <div className="space-y-8">
          <section>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="headline text-3xl">Car sourcing</h2>
              <ButtonLink to="/sourcing/new" variant="outline">New search</ButtonLink>
            </div>
            {sourcing.loading ? <Spinner /> : sourcing.error ? <ErrorBox>{sourcing.error}</ErrorBox> :
              (sourcing.data ?? []).length === 0 ? (
                <Empty title="You haven't started a car search yet">
                  <ButtonLink to="/sourcing" className="mt-3">Find out how it works</ButtonLink>
                </Empty>
              ) : (
                <div className="space-y-2">{sourcing.data!.map((r) => <RequestRow key={r.id} r={r} to={`/sourcing/${r.id}`} />)}</div>
              )}
          </section>
          {(guidance.data ?? []).length > 0 && (
            <section>
              <h2 className="headline mb-3 text-3xl">Guided purchase</h2>
              <div className="space-y-3">{guidance.data!.map((g) => <GuidanceCard key={g.id} g={g} onChange={guidance.reload} />)}</div>
            </section>
          )}
        </div>
        <aside>{profile && <ProfileForm key={`${profile.full_name}|${profile.phone}`} initialName={profile.full_name ?? ""} initialPhone={profile.phone ?? ""} id={profile.id} />}</aside>
      </div>
    </Container>
  );
}

function ProfileForm({ id, initialName, initialPhone }: { id: string; initialName: string; initialPhone: string }) {
  const [name, setName] = useState(initialName);
  const [phone, setPhone] = useState(initialPhone);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setMsg(null);
    const { error } = await supabase.from("profiles").update({ full_name: name.trim() || null, phone: phone.trim() || null }).eq("id", id);
    setBusy(false);
    setMsg(error ? { ok: false, text: error.message } : { ok: true, text: "Saved." });
  }

  return (
    <Card className="p-5">
      <h2 className="mb-3 font-bold">Your details</h2>
      <form onSubmit={submit} className="space-y-3">
        <Field label="Full name"><Input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" /></Field>
        <Field label="Phone"><Input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" /></Field>
        {msg && (msg.ok ? <Notice>{msg.text}</Notice> : <ErrorBox>{msg.text}</ErrorBox>)}
        <Button type="submit" busy={busy} variant="dark">Save</Button>
      </form>
    </Card>
  );
}
