"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { CodeSignIn, PhoneButton } from "@/components/code-sign-in";
import { GoogleButton } from "@/components/google-button";
import { Check, Loading, Problem, Waking, TextField, useAction } from "@/components/ui";
import { isAdult } from "@/lib/age";
import { api, ApiError, unwrap } from "@/lib/api/client";
import { must, readable } from "@/lib/auth-errors";
import { safeNext } from "@/lib/next-path";
import { nextStep, useSession } from "@/lib/session";
import { auth, GOOGLE, pending, returned } from "@/lib/supabase";

/** Age comes first: someone under 18 is told so before any account, here or at Supabase, exists. */
export default function Join() {
  const t = useTranslations("auth");
  const router = useRouter();
  const { user, me, error: meError, refresh, leave } = useSession();
  const [step, setStep] = useState<"about" | "sign-in" | "phone" | "young">("about");
  const [typed, setName] = useState<string | null>(null);
  // Google already told us the name; it stays editable.
  const name = typed ?? (user?.user_metadata.full_name as string | undefined) ?? "";
  const [born, setBorn] = useState("");
  const [terms, setTerms] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { busy, error, run } = useAction();
  const heading = useRef<HTMLHeadingElement>(null);
  // Shown until the next try. Read after mounting, because the server never sees this part of the address.
  const [came, setCame] = useState<unknown>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { if (returned) setCame(readable(returned, t)); }, [t]);
  const attempt = (work: () => Promise<unknown>) => { setCame(null); void run(() => work().catch((e) => { throw readable(e, t); })); };

  useEffect(() => { if (me?.registered) router.replace(nextStep(me) ?? safeNext(new URLSearchParams(location.search).get("next"))); }, [me, router]);
  useEffect(() => { heading.current?.focus(); }, [step]);

  const register = async (who = { name: name.trim(), born }) => {
    try {
      await unwrap(api.POST("/api/v1/accounts/register", { body: { displayName: who.name, dateOfBirth: who.born, acceptTerms: true } }));
      pending.clear();
    } catch (e) {
      // Only an existing sign-in that skipped the first screen can reach this; the server has removed it.
      if (e instanceof ApiError && e.code === "UNDER_18") { setStep("young"); pending.clear(); await leave(); return; }
      throw e;
    }
    await refresh();
  };

  // The link in the email opens here, already signed in. Finish with what was typed before, if this is the same browser.
  const finishing = useRef(false);
  const needsAccount = !!user && !!me && !me.registered;
  useEffect(() => {
    const kept = pending.get();
    if (!needsAccount || finishing.current || !kept?.name || !kept.born || (kept.email && kept.email.toLowerCase() !== user?.email?.toLowerCase())) return;
    finishing.current = true;
    attempt(() => register(kept));
  });

  if (user === undefined || me?.registered || (user && !me && !meError)) return <Loading label={user ? t("opening") : undefined} />;

  if (user && meError?.code === "OFFLINE") return <Waking retry={() => void refresh()} />;
  const remember = () => pending.set({ email: "", name: name.trim(), born });
  if (step === "phone" && !user) return <CodeSignIn by="phone" before={remember} onBack={() => setStep("sign-in")} />;

  if (step === "young") {
    return (
      <>
        <h1 ref={heading} tabIndex={-1} className="title outline-none">{t("young-title")}</h1>
        <p className="mt-4">{t("young-text")}</p>
        <p className="mt-3">{t("young-keep")}</p>
        <Link href="/" className="btn mt-7">{t("home")}</Link>
      </>
    );
  }

  if (step === "sign-in") {
    return (
      <>
        <h1 ref={heading} tabIndex={-1} className="title outline-none">{t("choose-sign-in")}</h1>
        <p className="mt-2 mb-7 text-muted">{t("choose-lead", { name: name.trim() })}</p>
        {GOOGLE && <>
          <GoogleButton disabled={busy} run={attempt} before={remember} />
          <PhoneButton disabled={busy} onClick={() => setStep("phone")} />
          <p className="my-5 text-center text-muted">{t("or-email")}</p>
        </>}
        <form className="grid gap-4" onSubmit={(e) => {
          e.preventDefault();
          attempt(async () => {
            const made = await must(auth.signUp({ email: email.trim(), password, options: { emailRedirectTo: `${location.origin}/join${location.search}` } }));
            // For an address that is already in use, Supabase answers with an empty shell instead of an error.
            if (!made.user?.identities?.length) throw { code: "user_already_exists" };
            pending.set({ email: email.trim(), name: name.trim(), born });
            // With a session at once there is nothing to confirm, and the effect above finishes the account.
            if (!made.session) router.push("/verify-email");
          });
        }}>
          <TextField label={t("email")} type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          <TextField label={t("password")} hint={t("password-hint")} type="password" autoComplete="new-password" required minLength={10} value={password} onChange={(e) => setPassword(e.target.value)} />
          <Problem error={error ?? meError ?? came} />
          <button className="btn btn-primary" disabled={busy}>{busy ? t("creating") : t("create")}</button>
        </form>
        <button type="button" className="btn btn-quiet mt-3" onClick={() => setStep("about")}>{t("back")}</button>
      </>
    );
  }

  return (
    <>
      <h1 ref={heading} tabIndex={-1} className="title outline-none">{t("join-title")}</h1>
      <p className="mt-2 mb-7 text-muted">{user ? t("finish-lead") : t("join-lead")}</p>
      <form className="grid gap-4" onSubmit={(e) => {
        e.preventDefault();
        if (!isAdult(born)) setStep("young");
        else if (user) attempt(() => register());
        else setStep("sign-in");
      }}>
        <TextField label={t("name")} autoComplete="name" required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
        <TextField label={t("born")} hint={t("born-hint")} type="date" autoComplete="bday" required min="1905-01-01" max={new Date().toISOString().slice(0, 10)} value={born} onChange={(e) => setBorn(e.target.value)} />
        <Check required checked={terms} onChange={(e) => setTerms(e.target.checked)} label={t.rich("accept", {
          terms: (c) => <Link className="link" href="/terms" target="_blank">{c}</Link>, privacy: (c) => <Link className="link" href="/privacy" target="_blank">{c}</Link>,
        })} />
        <Problem error={error ?? meError ?? came} />
        <button className="btn btn-primary" disabled={busy}>{t("continue")}</button>
      </form>
      <p className="mt-6">{t("have-account")} <Link href="/sign-in" className="link inline-flex min-h-11 items-center">{t("sign-in")}</Link></p>
    </>
  );
}
