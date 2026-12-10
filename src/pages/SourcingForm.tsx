import { useEffect, useState, type FormEvent } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router";
import { X } from "lucide-react";
import { supabase } from "../lib/supabase";
import { BODY_TYPES, FEATURES, FUELS, MAKES, TRANSMISSIONS } from "../lib/options";
import { toPence, toPounds } from "../lib/format";
import type { SourcingRequest } from "../lib/types";
import { useSettings } from "../lib/settings";
import { Button, Card, Chips, ErrorBox, Field, Input, PageHeader, Select, Spinner, Textarea } from "../components/ui";
import { Container } from "../components/Layout";

const thisYear = new Date().getFullYear();

export default function SourcingForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { settings } = useSettings();
  const [loading, setLoading] = useState(Boolean(id));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [budgetMin, setBudgetMin] = useState("");
  const [params] = useSearchParams();
  const [budgetMax, setBudgetMax] = useState((params.get("max") ?? "").replace(/\D/g, ""));
  const [makes, setMakes] = useState<string[]>([]);
  const [models, setModels] = useState("");
  const [bodies, setBodies] = useState<string[]>([]);
  const [fuels, setFuels] = useState<string[]>([]);
  const [gearboxes, setGearboxes] = useState<string[]>([]);
  const [minYear, setMinYear] = useState("");
  const [maxMileage, setMaxMileage] = useState("");
  const [minSeats, setMinSeats] = useState("");
  const [features, setFeatures] = useState<string[]>([]);
  const [location, setLocation] = useState("");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (!id) return;
    supabase.from("sourcing_requests").select("*").eq("id", id).maybeSingle().then(({ data, error }) => {
      setLoading(false);
      if (error || !data) { setError(error?.message ?? "Request not found"); return; }
      const r = data as SourcingRequest;
      setBudgetMin(toPounds(r.budget_min_pence)); setBudgetMax(toPounds(r.budget_max_pence));
      setMakes(r.makes); setModels(r.models.join(", ")); setBodies(r.body_types); setFuels(r.fuel_types);
      setGearboxes(r.transmissions); setMinYear(r.min_year ? String(r.min_year) : "");
      setMaxMileage(r.max_mileage ? String(r.max_mileage) : ""); setMinSeats(r.min_seats ? String(r.min_seats) : "");
      setFeatures(r.must_have_features); setLocation(r.location ?? ""); setNotes(r.notes ?? "");
    });
  }, [id]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const max = toPence(budgetMax);
    const min = toPence(budgetMin);
    if (!max) { setError("Please enter your maximum budget."); return; }
    if (min && min > max) { setError("Your minimum budget is higher than your maximum."); return; }
    setBusy(true); setError(null);
    const row = {
      budget_min_pence: min,
      budget_max_pence: max,
      makes,
      models: models.split(",").map((m) => m.trim()).filter(Boolean),
      body_types: bodies,
      fuel_types: fuels,
      transmissions: gearboxes,
      min_year: minYear ? Number(minYear) : null,
      max_mileage: maxMileage ? Number(maxMileage) : null,
      min_seats: minSeats ? Number(minSeats) : null,
      must_have_features: features,
      location: location.trim() || null,
      notes: notes.trim() || null,
    };
    const res = id
      ? await supabase.from("sourcing_requests").update(row).eq("id", id).select("id").single()
      : await supabase.from("sourcing_requests").insert(row).select("id").single();
    setBusy(false);
    if (res.error) { setError(res.error.message); return; }
    navigate(`/sourcing/${(res.data as { id: string }).id}`);
  }

  if (loading) return <Spinner />;

  return (
    <Container className="max-w-3xl">
      <PageHeader
        title={id ? "Edit your requirements" : "What car are you looking for?"}
        intro={<>Only the budget is required. Anything you leave blank counts as "don't mind", so it won't stop a car matching. We show you cars that fit at least {settings.match_threshold}%.</>}
      />
      <form onSubmit={submit} className="space-y-5">
        <Card className="space-y-4 p-5">
          <h2 className="font-bold">Budget</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Minimum (optional)"><Input inputMode="decimal" placeholder="£" value={budgetMin} onChange={(e) => setBudgetMin(e.target.value)} /></Field>
            <Field label="Maximum" hint="Cars up to 10% over still score partly — handy for negotiating.">
              <Input required inputMode="decimal" placeholder="£" value={budgetMax} onChange={(e) => setBudgetMax(e.target.value)} />
            </Field>
          </div>
        </Card>

        <Card className="space-y-4 p-5">
          <h2 className="font-bold">Make and model</h2>
          <Field label="Makes" hint="Add as many as you'd consider.">
            <Select value="" onChange={(e) => { const v = e.target.value; if (v && !makes.includes(v)) setMakes([...makes, v]); }}>
              <option value="">Add a make…</option>
              {MAKES.filter((m) => !makes.includes(m)).map((m) => <option key={m}>{m}</option>)}
            </Select>
          </Field>
          {makes.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {makes.map((m) => (
                <button key={m} type="button" onClick={() => setMakes(makes.filter((x) => x !== m))}
                  className="inline-flex items-center gap-1 rounded-full bg-accent px-3.5 py-1.5 text-sm font-medium text-white" aria-label={`Remove ${m}`}>
                  {m}<X className="size-3.5" />
                </button>
              ))}
            </div>
          )}
          <Field label="Models (optional)" hint="Separate with commas, e.g. Golf, Focus, Civic.">
            <Input value={models} onChange={(e) => setModels(e.target.value)} />
          </Field>
        </Card>

        <Card className="space-y-4 p-5">
          <h2 className="font-bold">The car</h2>
          <Field label="Body type"><Chips options={BODY_TYPES} value={bodies} onChange={setBodies} /></Field>
          <Field label="Fuel"><Chips options={FUELS} value={fuels} onChange={setFuels} /></Field>
          <Field label="Gearbox"><Chips options={TRANSMISSIONS} value={gearboxes} onChange={setGearboxes} /></Field>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Oldest year">
              <Select value={minYear} onChange={(e) => setMinYear(e.target.value)}>
                <option value="">Any</option>
                {Array.from({ length: 25 }, (_, i) => thisYear - i).map((y) => <option key={y}>{y}</option>)}
              </Select>
            </Field>
            <Field label="Max mileage">
              <Input inputMode="numeric" placeholder="Any" value={maxMileage} onChange={(e) => setMaxMileage(e.target.value.replace(/\D/g, ""))} />
            </Field>
            <Field label="Seats, at least">
              <Select value={minSeats} onChange={(e) => setMinSeats(e.target.value)}>
                <option value="">Any</option>{[2, 4, 5, 7, 8, 9].map((n) => <option key={n}>{n}</option>)}
              </Select>
            </Field>
          </div>
        </Card>

        <Card className="space-y-4 p-5">
          <h2 className="font-bold">Must-have features</h2>
          <Chips options={FEATURES} value={features} onChange={setFeatures} />
        </Card>

        <Card className="space-y-4 p-5">
          <Field label="Where are you based? (optional)"><Input placeholder="Town or postcode area" value={location} onChange={(e) => setLocation(e.target.value)} /></Field>
          <Field label="Anything else we should know? (optional)">
            <Textarea placeholder="e.g. needs a big boot for a dog crate, prefer a light colour, would part-exchange my 2015 Corsa" value={notes} onChange={(e) => setNotes(e.target.value)} />
          </Field>
        </Card>

        {error && <ErrorBox>{error}</ErrorBox>}
        <div className="flex justify-end gap-3">
          <Button type="button" variant="ghost" onClick={() => navigate(-1)}>Cancel</Button>
          <Button type="submit" busy={busy} className="px-6">{id ? "Save changes" : "Continue"}</Button>
        </div>
      </form>
    </Container>
  );
}
