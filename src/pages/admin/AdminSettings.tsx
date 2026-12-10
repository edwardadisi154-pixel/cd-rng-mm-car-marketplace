import { useState, type FormEvent } from "react";
import type { Settings } from "../../lib/types";
import { supabase } from "../../lib/supabase";
import { useSettings } from "../../lib/settings";
import { toPence, toPounds } from "../../lib/format";
import { Button, Card, ErrorBox, Field, Input, Notice, PageHeader, Spinner, Textarea } from "../../components/ui";

export default function AdminSettings() {
  const { settings, loading, reload } = useSettings();
  if (loading) return <Spinner />;
  return <SettingsForm settings={settings} reload={reload} />;
}

function SettingsForm({ settings, reload }: { settings: Settings; reload: () => void }) {
  const [fee, setFee] = useState(toPounds(settings.sourcing_fee_pence));
  const [days, setDays] = useState(String(settings.sourcing_days));
  const [threshold, setThreshold] = useState(String(settings.match_threshold));
  const [instructions, setInstructions] = useState(settings.payment_instructions);
  const [email, setEmail] = useState(settings.contact_email ?? "");
  const [phone, setPhone] = useState(settings.contact_phone ?? "");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setMsg(null);
    const { error } = await supabase.from("settings").update({
      sourcing_fee_pence: toPence(fee) ?? 0,
      sourcing_days: Number(days),
      match_threshold: Number(threshold),
      payment_instructions: instructions.trim(),
      contact_email: email.trim() || null,
      contact_phone: phone.trim() || null,
      updated_at: new Date().toISOString(),
    }).eq("id", 1);
    setBusy(false);
    if (error) setMsg({ ok: false, text: error.message }); else { setMsg({ ok: true, text: "Settings saved." }); reload(); }
  }

  return (
    <>
      <PageHeader title="Settings" />
      <form onSubmit={submit} className="max-w-2xl space-y-5">
        <Card className="space-y-4 p-5">
          <h2 className="font-bold">Car sourcing</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Fee £"><Input required inputMode="decimal" value={fee} onChange={(e) => setFee(e.target.value)} /></Field>
            <Field label="Access (days)"><Input required type="number" min={1} value={days} onChange={(e) => setDays(e.target.value)} /></Field>
            <Field label="Match threshold %" hint="Customers only see cars at or above this."><Input required type="number" min={1} max={100} value={threshold} onChange={(e) => setThreshold(e.target.value)} /></Field>
          </div>
          <Field label="Payment instructions" hint="Shown to customers who haven't paid yet, next to their payment reference. Put your bank details here.">
            <Textarea rows={5} value={instructions} onChange={(e) => setInstructions(e.target.value)}
              placeholder={"Bank: …\nAccount name: …\nSort code: …\nAccount number: …"} />
          </Field>
        </Card>
        <Card className="space-y-4 p-5">
          <h2 className="font-bold">Contact details</h2>
          <p className="text-sm text-slate-500">Shown in the site footer.</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Email"><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
            <Field label="Phone"><Input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} /></Field>
          </div>
        </Card>
        {msg && (msg.ok ? <Notice>{msg.text}</Notice> : <ErrorBox>{msg.text}</ErrorBox>)}
        <Button type="submit" busy={busy} className="px-8">Save settings</Button>
      </form>
    </>
  );
}
