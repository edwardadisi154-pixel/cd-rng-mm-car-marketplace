import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { ArrowLeft, ArrowLeftRight, ArrowUpDown, Box, Film, ImagePlus, Rotate3d, Trash2 } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { unwrap, useAsync } from "../../lib/useAsync";
import type { Car, CarStatus, ListingType } from "../../lib/types";
import { BODY_TYPES, FEATURES, FUELS, MAKES, TRANSMISSIONS } from "../../lib/options";
import { carTitle, date, toPence, toPounds, TYPE_LABEL } from "../../lib/format";
import { scoreTone } from "../../lib/sourcing";
import { Spin360 } from "../../components/Spin360";
import { CarModel } from "../../components/CarModel";
import { SpinVideo } from "../../components/SpinVideo";
import { Badge, Button, Card, Chips, ErrorBox, Field, Input, Notice, PageHeader, Select, Spinner, Textarea } from "../../components/ui";

interface Form {
  listing_type: ListingType; status: CarStatus; seller_type: "dealer" | "private";
  make: string; model: string; variant: string; year: string; mileage: string;
  fuel: string; transmission: string; body_type: string; colour: string;
  doors: string; seats: string; engine_size: string;
  price: string; hire_daily: string; hire_weekly: string; hire_deposit: string;
  location: string; description: string; features: string[]; photos: string[]; spin_photos: string[]; model_url: string; spin_video_url: string;
}

const empty: Form = {
  listing_type: "sale", status: "available", seller_type: "dealer",
  make: "", model: "", variant: "", year: String(new Date().getFullYear() - 3), mileage: "",
  fuel: "", transmission: "", body_type: "", colour: "", doors: "5", seats: "5", engine_size: "",
  price: "", hire_daily: "", hire_weekly: "", hire_deposit: "",
  location: "", description: "", features: [], photos: [], spin_photos: [], model_url: "", spin_video_url: "",
};

const fromCar = (c: Car): Form => ({
  listing_type: c.listing_type, status: c.status, seller_type: c.seller_type,
  make: c.make, model: c.model, variant: c.variant ?? "", year: String(c.year), mileage: c.mileage?.toString() ?? "",
  fuel: c.fuel ?? "", transmission: c.transmission ?? "", body_type: c.body_type ?? "", colour: c.colour ?? "",
  doors: c.doors?.toString() ?? "", seats: c.seats?.toString() ?? "", engine_size: c.engine_size?.toString() ?? "",
  price: toPounds(c.price_pence), hire_daily: toPounds(c.hire_daily_pence), hire_weekly: toPounds(c.hire_weekly_pence),
  hire_deposit: toPounds(c.hire_deposit_pence), location: c.location ?? "", description: c.description ?? "",
  features: c.features, photos: c.photos, spin_photos: c.spin_photos ?? [], model_url: c.model_url ?? "", spin_video_url: c.spin_video_url ?? "",
});

const int = (s: string) => (s.trim() === "" ? null : Math.round(Number(s)));

export default function AdminCarForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [f, setF] = useState<Form>(empty);
  const [loading, setLoading] = useState(Boolean(id));
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const set = <K extends keyof Form>(k: K, v: Form[K]) => { setF((p) => ({ ...p, [k]: v })); setSaved(false); };

  useEffect(() => {
    if (!id) return;
    supabase.from("cars").select("*").eq("id", id).maybeSingle().then(({ data, error }) => {
      setLoading(false);
      if (error || !data) setError(error?.message ?? "Car not found");
      else setF(fromCar(data as Car));
    });
  }, [id]);

  const hire = f.listing_type === "hire";

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setUploading(true); setError(null);
    const urls: string[] = [];
    for (const file of Array.from(files)) {
      if (!file.type.startsWith("image/")) continue;
      const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const path = `${id ?? "new"}/${crypto.randomUUID()}.${ext}`;
      const { error } = await supabase.storage.from("car-photos").upload(path, file, { cacheControl: "31536000", contentType: file.type });
      if (error) { setError(`Upload failed: ${error.message}`); break; }
      urls.push(supabase.storage.from("car-photos").getPublicUrl(path).data.publicUrl);
    }
    setUploading(false);
    if (urls.length) set("photos", [...f.photos, ...urls]);
  }

  const move = (i: number) => {
    if (i === 0) return;
    const p = [...f.photos];
    [p[i - 1], p[i]] = [p[i], p[i - 1]];
    set("photos", p);
  };

  // 360° frames: uploaded a few at a time, kept in file-name order (the order the camera took them).
  const [spinProgress, setSpinProgress] = useState<string | null>(null);
  async function uploadSpin(files: FileList | null) {
    const list = Array.from(files ?? []).filter((x) => x.type.startsWith("image/"))
      .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
    if (list.length < 2) { if (list.length) setError("A 360° spin needs at least 2 photos (ideally 24–36)."); return; }
    setError(null);
    const folder = `${id ?? "new"}/spin-${crypto.randomUUID().slice(0, 8)}`;
    const urls: string[] = new Array(list.length);
    let done = 0;
    setSpinProgress(`Uploading 0 / ${list.length}`);
    try {
      for (let start = 0; start < list.length; start += 4) {
        await Promise.all(list.slice(start, start + 4).map(async (file, k) => {
          const i = start + k;
          const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
          const path = `${folder}/${String(i + 1).padStart(3, "0")}.${ext}`;
          const { error } = await supabase.storage.from("car-photos").upload(path, file, { cacheControl: "31536000", contentType: file.type });
          if (error) throw error;
          urls[i] = supabase.storage.from("car-photos").getPublicUrl(path).data.publicUrl;
          setSpinProgress(`Uploading ${++done} / ${list.length}`);
        }));
      }
      set("spin_photos", urls);
    } catch (err) {
      setError(`360° upload failed: ${(err as Error).message}`);
    } finally {
      setSpinProgress(null);
    }
  }

  // A turntable video of the car.
  const [videoBusy, setVideoBusy] = useState(false);
  async function uploadVideo(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("video/")) { setError("Please choose a video file (MP4 works best)."); return; }
    if (file.size > 50 * 1024 * 1024) {
      setError(`That video is ${Math.round(file.size / 1024 / 1024)} MB. The limit is 50 MB; trim it to one full turn or lower the resolution.`);
      return;
    }
    setError(null); setVideoBusy(true);
    const ext = file.name.split(".").pop()?.toLowerCase() || "mp4";
    const path = `${id ?? "new"}/turntable-${crypto.randomUUID().slice(0, 8)}.${ext}`;
    const { error } = await supabase.storage.from("car-photos").upload(path, file, { cacheControl: "31536000", contentType: file.type });
    setVideoBusy(false);
    if (error) { setError(`Video upload failed: ${error.message}`); return; }
    set("spin_video_url", supabase.storage.from("car-photos").getPublicUrl(path).data.publicUrl);
  }

  // The car's own 3D model (.glb).
  const [modelBusy, setModelBusy] = useState(false);
  async function uploadModel(file: File | undefined) {
    if (!file) return;
    if (!/\.glb$/i.test(file.name)) { setError("Please choose a .glb file (a single-file 3D model)."); return; }
    if (file.size > 50 * 1024 * 1024) {
      setError(`That model is ${Math.round(file.size / 1024 / 1024)} MB. The limit is 50 MB; ask for a compressed (Draco) .glb or reduce its textures.`);
      return;
    }
    setError(null); setModelBusy(true);
    const path = `${id ?? "new"}/model-${crypto.randomUUID().slice(0, 8)}.glb`;
    const { error } = await supabase.storage.from("car-photos").upload(path, file, { cacheControl: "31536000", contentType: "model/gltf-binary" });
    setModelBusy(false);
    if (error) { setError(`3D model upload failed: ${error.message}`); return; }
    set("model_url", supabase.storage.from("car-photos").getPublicUrl(path).data.publicUrl);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const price = toPence(f.price);
    const daily = toPence(f.hire_daily);
    if (hire && daily == null) { setError("Enter a daily hire price."); return; }
    if (!hire && price == null) { setError("Enter a price."); return; }
    const row = {
      listing_type: f.listing_type, status: f.status, seller_type: f.seller_type,
      make: f.make.trim(), model: f.model.trim(), variant: f.variant.trim() || null,
      year: Number(f.year), mileage: int(f.mileage),
      fuel: f.fuel || null, transmission: f.transmission || null, body_type: f.body_type || null,
      colour: f.colour.trim() || null, doors: int(f.doors), seats: int(f.seats),
      engine_size: f.engine_size.trim() === "" ? null : Number(f.engine_size),
      price_pence: hire ? null : price,
      hire_daily_pence: hire ? daily : null,
      hire_weekly_pence: hire ? toPence(f.hire_weekly) : null,
      hire_deposit_pence: hire ? toPence(f.hire_deposit) : null,
      location: f.location.trim() || null, description: f.description.trim() || null,
      features: f.features, photos: f.photos, spin_photos: f.spin_photos, model_url: f.model_url || null, spin_video_url: f.spin_video_url || null,
    };
    setBusy(true);
    const res = id
      ? await supabase.from("cars").update(row).eq("id", id).select("id").single()
      : await supabase.from("cars").insert(row).select("id").single();
    setBusy(false);
    if (res.error) { setError(res.error.message); return; }
    if (id) { setSaved(true); matches.reload(); }
    else navigate(`/admin/cars/${(res.data as { id: string }).id}`, { replace: true });
  }

  async function remove() {
    if (!id || !confirm("Delete this car permanently? Enquiries and bookings about it will lose their link.")) return;
    setBusy(true);
    const { error } = await supabase.from("cars").delete().eq("id", id);
    setBusy(false);
    if (error) setError(error.message); else navigate("/admin/cars");
  }

  const matches = useAsync(
    async () => (id ? (unwrap(await supabase.rpc("car_matching_requests", { p_car: id })) as MatchRow[]) : []),
    [id],
  );

  if (loading) return <Spinner />;

  return (
    <>
      <Link to="/admin/cars" className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-fg"><ArrowLeft className="size-4" />All cars</Link>
      <PageHeader title={id ? carTitle({ year: Number(f.year), make: f.make, model: f.model, variant: f.variant }) : "Add a car"} />
      <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
        <form onSubmit={submit} className="space-y-5">
          <Card className="space-y-4 p-5">
            <Field label="Listing">
              <div className="grid gap-2 sm:grid-cols-3">
                {(Object.keys(TYPE_LABEL) as ListingType[]).map((t) => (
                  <button key={t} type="button" onClick={() => set("listing_type", t)}
                    className={`rounded-xl border p-3 text-left text-sm ${f.listing_type === t ? "border-accent ring-2 ring-accent" : "border-line-strong"}`}>
                    <span className="block font-semibold">{TYPE_LABEL[t]}</span>
                    <span className="text-dim">
                      {t === "sale" ? "Public listing; also offered to sourcing customers" : t === "hire" ? "Public hire listing" : "Hidden; only shown to matching sourcing customers"}
                    </span>
                  </button>
                ))}
              </div>
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Status">
                <Select value={f.status} onChange={(e) => set("status", e.target.value as CarStatus)}>
                  <option value="available">Available</option><option value="reserved">Reserved</option>
                  <option value="sold">Sold</option><option value="hidden">Hidden</option>
                </Select>
              </Field>
              <Field label="Seller">
                <Select value={f.seller_type} onChange={(e) => set("seller_type", e.target.value as "dealer" | "private")}>
                  <option value="dealer">Dealer / our stock</option><option value="private">Private seller</option>
                </Select>
              </Field>
            </div>
          </Card>

          <Card className="space-y-4 p-5">
            <h2 className="font-bold">The car</h2>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Make">
                <Input required list="makes" value={f.make} onChange={(e) => set("make", e.target.value)} />
                <datalist id="makes">{MAKES.map((m) => <option key={m} value={m} />)}</datalist>
              </Field>
              <Field label="Model"><Input required value={f.model} onChange={(e) => set("model", e.target.value)} /></Field>
              <Field label="Variant / trim"><Input placeholder="e.g. 1.5 TSI Life" value={f.variant} onChange={(e) => set("variant", e.target.value)} /></Field>
              <Field label="Year"><Input required type="number" min={1950} max={2100} value={f.year} onChange={(e) => set("year", e.target.value)} /></Field>
              <Field label="Mileage"><Input type="number" min={0} value={f.mileage} onChange={(e) => set("mileage", e.target.value)} /></Field>
              <Field label="Engine (litres)"><Input type="number" step="0.1" min={0} value={f.engine_size} onChange={(e) => set("engine_size", e.target.value)} /></Field>
              <Field label="Fuel"><Select value={f.fuel} onChange={(e) => set("fuel", e.target.value)}><option value="">—</option>{FUELS.map((x) => <option key={x}>{x}</option>)}</Select></Field>
              <Field label="Gearbox"><Select value={f.transmission} onChange={(e) => set("transmission", e.target.value)}><option value="">—</option>{TRANSMISSIONS.map((x) => <option key={x}>{x}</option>)}</Select></Field>
              <Field label="Body"><Select value={f.body_type} onChange={(e) => set("body_type", e.target.value)}><option value="">—</option>{BODY_TYPES.map((x) => <option key={x}>{x}</option>)}</Select></Field>
              <Field label="Colour"><Input placeholder="e.g. Metallic grey" value={f.colour} onChange={(e) => set("colour", e.target.value)} /></Field>
              <Field label="Doors"><Input type="number" min={1} max={9} value={f.doors} onChange={(e) => set("doors", e.target.value)} /></Field>
              <Field label="Seats"><Input type="number" min={1} max={99} value={f.seats} onChange={(e) => set("seats", e.target.value)} /></Field>
            </div>
            <Field label="Location"><Input placeholder="Town" value={f.location} onChange={(e) => set("location", e.target.value)} /></Field>
          </Card>

          <Card className="space-y-4 p-5">
            <div>
              <h2 className="font-bold">360° turntable video</h2>
              <p className="mt-1 text-sm text-muted">
                A video of the car turning round. It plays slowly on a continuous loop in the showroom / hire fleet and on the car's
                page; clicking it opens the ad. For a smooth loop, trim it to exactly one full turn. MP4 (H.264) plays everywhere;
                iPhone .mov files may not play in every browser. Up to 50 MB.
              </p>
            </div>
            {f.spin_video_url && (
              <>
                <SpinVideo src={f.spin_video_url} alt="Turntable preview" className="aspect-[16/10] w-full rounded-xl" />
                <Button type="button" variant="ghost" className="text-red-400" onClick={() => set("spin_video_url", "")}>
                  <Trash2 className="size-4" />Remove video
                </Button>
              </>
            )}
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-line-strong px-4 py-6 text-sm font-semibold text-muted hover:border-dim hover:text-fg">
              {videoBusy ? <Spinner label="Uploading video…" /> : <><Film className="size-5" />{f.spin_video_url ? "Replace video" : "Add turntable video"}</>}
              <input type="file" accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov" className="sr-only" disabled={videoBusy}
                onChange={(e) => { void uploadVideo(e.target.files?.[0]); e.target.value = ""; }} />
            </label>
            {f.spin_video_url && <p className="text-xs text-dim">Remember to save the car after changing the video.</p>}
          </Card>

          <Card className="space-y-4 p-5">
            <div>
              <h2 className="font-bold">3D model</h2>
              <p className="mt-1 text-sm text-muted">
                Upload the car's own 3D model as a .glb file (up to 50 MB). It's shown in the showroom / fleet and on the car's page,
                where customers can turn it and zoom in. If the file has its own spin animation, that plays.
              </p>
            </div>
            {f.model_url && (
              <>
                <CarModel url={f.model_url} zoom className="aspect-[16/10] w-full rounded-xl" />
                <Button type="button" variant="ghost" className="text-red-400" onClick={() => set("model_url", "")}>
                  <Trash2 className="size-4" />Remove 3D model
                </Button>
              </>
            )}
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-line-strong px-4 py-6 text-sm font-semibold text-muted hover:border-dim hover:text-fg">
              {modelBusy ? <Spinner label="Uploading 3D model…" /> : <><Box className="size-5" />{f.model_url ? "Replace 3D model (.glb)" : "Add 3D model (.glb)"}</>}
              <input type="file" accept=".glb,model/gltf-binary" className="sr-only" disabled={modelBusy}
                onChange={(e) => { void uploadModel(e.target.files?.[0]); e.target.value = ""; }} />
            </label>
            {f.model_url && <p className="text-xs text-dim">Remember to save the car after changing the 3D model.</p>}
          </Card>

          <Card className="space-y-4 p-5">
            <div>
              <h2 className="font-bold">360° spin</h2>
              <p className="mt-1 text-sm text-muted">
                Lets customers drag to turn the real car. Walk slowly round it, keeping the same distance and height,
                and take 24–36 photos at even steps (landscape). Then select them all here; they're put in order by file name.
              </p>
            </div>
            {f.spin_photos.length > 1 && (
              <>
                <Spin360 frames={f.spin_photos} alt="360° preview" className="aspect-[16/10] w-full rounded-xl" />
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="text-dim">{f.spin_photos.length} frames.</span>
                  <Button type="button" variant="ghost" onClick={() => set("spin_photos", [...f.spin_photos].reverse())}>
                    <ArrowUpDown className="size-4" />Turns the wrong way? Reverse
                  </Button>
                  <Button type="button" variant="ghost" className="text-red-400" onClick={() => set("spin_photos", [])}>
                    <Trash2 className="size-4" />Remove 360°
                  </Button>
                </div>
              </>
            )}
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-line-strong px-4 py-6 text-sm font-semibold text-muted hover:border-dim hover:text-fg">
              {spinProgress ? <Spinner label={spinProgress} /> : <><Rotate3d className="size-5" />{f.spin_photos.length ? "Replace 360° photos" : "Add 360° photos"}</>}
              <input type="file" accept="image/*" multiple className="sr-only" disabled={Boolean(spinProgress)}
                onChange={(e) => { void uploadSpin(e.target.files); e.target.value = ""; }} />
            </label>
            {f.spin_photos.length > 0 && <p className="text-xs text-dim">Remember to save the car after changing the 360°.</p>}
          </Card>

          <Card className="space-y-4 p-5">
            <h2 className="font-bold">Price</h2>
            {hire ? (
              <div className="grid gap-4 sm:grid-cols-3">
                <Field label="Per day £"><Input required inputMode="decimal" value={f.hire_daily} onChange={(e) => set("hire_daily", e.target.value)} /></Field>
                <Field label="Per week £" hint="Optional; used for 7+ days"><Input inputMode="decimal" value={f.hire_weekly} onChange={(e) => set("hire_weekly", e.target.value)} /></Field>
                <Field label="Deposit £"><Input inputMode="decimal" value={f.hire_deposit} onChange={(e) => set("hire_deposit", e.target.value)} /></Field>
              </div>
            ) : (
              <Field label="Price £" className="sm:w-1/3"><Input required inputMode="decimal" value={f.price} onChange={(e) => set("price", e.target.value)} /></Field>
            )}
          </Card>

          <Card className="space-y-4 p-5">
            <h2 className="font-bold">Photos</h2>
            <p className="text-sm text-dim">The first photo is the main one. Use the arrows to reorder.</p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {f.photos.map((p, i) => (
                <div key={p} className="group relative overflow-hidden rounded-lg border border-line">
                  <img src={p} alt={`Photo ${i + 1}`} className="aspect-[4/3] w-full object-cover" />
                  {i === 0 && <span className="absolute left-1.5 top-1.5"><Badge tone="yellow">Main</Badge></span>}
                  <div className="absolute bottom-1.5 right-1.5 flex gap-1">
                    {i > 0 && <button type="button" onClick={() => move(i)} aria-label="Move earlier" className="rounded bg-black/70 p-1.5 shadow"><ArrowLeftRight className="size-3.5" /></button>}
                    <button type="button" onClick={() => set("photos", f.photos.filter((x) => x !== p))} aria-label="Remove photo" className="rounded bg-black/70 p-1.5 text-red-600 shadow"><Trash2 className="size-3.5" /></button>
                  </div>
                </div>
              ))}
              <label className="flex aspect-[4/3] cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-line-strong text-sm text-dim hover:border-dim">
                {uploading ? <Spinner label="Uploading…" /> : <><ImagePlus className="size-6" />Add photos</>}
                <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => { void upload(e.target.files); e.target.value = ""; }} />
              </label>
            </div>
          </Card>

          <Card className="space-y-4 p-5">
            <Field label="Description"><Textarea rows={6} value={f.description} onChange={(e) => set("description", e.target.value)} /></Field>
            <Field label="Features" hint="These are what customers' must-have features are matched against.">
              <Chips options={[...FEATURES, ...f.features.filter((x) => !FEATURES.includes(x))]} value={f.features} onChange={(v) => set("features", v)} />
            </Field>
          </Card>

          {error && <ErrorBox>{error}</ErrorBox>}
          {saved && <Notice>Saved.</Notice>}
          <div className="flex flex-wrap justify-between gap-3">
            {id ? <Button type="button" variant="ghost" className="text-red-400" onClick={remove}>Delete car</Button> : <span />}
            <Button type="submit" busy={busy} disabled={uploading || modelBusy || videoBusy || Boolean(spinProgress)} className="px-8">{id ? "Save changes" : "Add car"}</Button>
          </div>
        </form>

        {id && f.listing_type !== "hire" && (
          <aside>
            <Card className="p-5 xl:sticky xl:top-20">
              <h2 className="font-bold">Matching sourcing customers</h2>
              <p className="mt-1 text-sm text-dim">Active customers this car fits. It already shows in their matches; you may want to give them a call.</p>
              {matches.loading ? <Spinner /> : (matches.data ?? []).length === 0 ? (
                <p className="mt-4 text-sm text-dim">None right now.</p>
              ) : (
                <ul className="mt-3 divide-y divide-line">
                  {matches.data!.map((m) => (
                    <li key={m.request_id} className="py-2.5 text-sm">
                      <div className="flex items-center justify-between gap-2">
                        <Link to={`/admin/sourcing/${m.request_id}`} className="font-semibold hover:underline">{m.full_name || m.email}</Link>
                        <Badge tone={scoreTone(m.score)}>{m.score}%</Badge>
                      </div>
                      <p className="text-dim">{[m.phone, m.email].filter(Boolean).join(" · ")}</p>
                      <p className="text-xs text-dim">Access until {date(m.access_until)}</p>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </aside>
        )}
      </div>
    </>
  );
}

interface MatchRow { request_id: string; score: number; full_name: string | null; email: string | null; phone: string | null; access_until: string }
