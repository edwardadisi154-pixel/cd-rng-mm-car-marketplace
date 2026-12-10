import { useState, type FormEvent } from "react";
import { Navigate, useSearchParams } from "react-router";
import { supabase } from "../lib/supabase";
import { useAuth } from "../lib/auth";
import { BRAND } from "../lib/config";
import { Button, Card, ErrorBox, Field, Input, Notice } from "../components/ui";
import { Container } from "../components/Layout";

type Mode = "signin" | "signup" | "link";

export default function SignIn() {
  const { session } = useAuth();
  const [params] = useSearchParams();
  const next = params.get("next")?.startsWith("/") ? params.get("next")! : "/account";
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  if (session) return <Navigate to={next} replace />;

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setError(null); setInfo(null);
    const redirect = `${window.location.origin}${next}`;
    if (mode === "signin") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setError(error.message);
    } else if (mode === "signup") {
      const { data, error } = await supabase.auth.signUp({
        email, password,
        options: { data: { full_name: fullName.trim(), phone: phone.trim() }, emailRedirectTo: redirect },
      });
      if (error) setError(error.message);
      else if (!data.session) setInfo("Check your email to confirm your account, then come back and sign in.");
    } else {
      const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: redirect, shouldCreateUser: true } });
      if (error) setError(error.message); else setInfo("We've emailed you a sign-in link. Open it on this device.");
    }
    setBusy(false);
  }

  const tab = (m: Mode, label: string) => (
    <button type="button" onClick={() => { setMode(m); setError(null); setInfo(null); }}
      className={`flex-1 rounded-lg px-3 py-2 text-xs font-bold uppercase tracking-wider transition ${mode === m ? "bg-accent text-white" : "text-muted hover:text-fg"}`}>
      {label}
    </button>
  );

  return (
    <Container className="max-w-md">
      <h1 className="headline text-center text-5xl">{mode === "signup" ? `Create your ${BRAND} account` : `Sign in to ${BRAND}`}</h1>
      <p className="mt-3 text-center text-muted">You need an account to use car sourcing and track your requests.</p>
      <Card className="mt-6 p-5">
        <div className="mb-6 flex gap-1 rounded-xl border border-line bg-bg p-1">
          {tab("signin", "Sign in")}{tab("signup", "Create account")}{tab("link", "Email link")}
        </div>
        <form onSubmit={submit} className="space-y-3">
          {mode === "signup" && (
            <>
              <Field label="Full name"><Input required value={fullName} onChange={(e) => setFullName(e.target.value)} autoComplete="name" /></Field>
              <Field label="Phone"><Input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" /></Field>
            </>
          )}
          <Field label="Email"><Input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></Field>
          {mode !== "link" && (
            <Field label="Password" hint={mode === "signup" ? "At least 8 characters." : undefined}>
              <Input required type="password" minLength={mode === "signup" ? 8 : undefined} value={password}
                onChange={(e) => setPassword(e.target.value)} autoComplete={mode === "signup" ? "new-password" : "current-password"} />
            </Field>
          )}
          {error && <ErrorBox>{error}</ErrorBox>}
          {info && <Notice>{info}</Notice>}
          <Button type="submit" busy={busy} className="w-full">
            {mode === "signin" ? "Sign in" : mode === "signup" ? "Create account" : "Email me a link"}
          </Button>
        </form>
      </Card>
    </Container>
  );
}
