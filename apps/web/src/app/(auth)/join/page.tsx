"use client";

import { createUserWithEmailAndPassword, sendEmailVerification } from "firebase/auth";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { GoogleButton } from "@/components/google-button";
import { Check, Loading, Problem, TextField, useAction } from "@/components/ui";
import { isAdult } from "@/lib/age";
import { api, ApiError, unwrap } from "@/lib/api/client";
import { readable } from "@/lib/auth-errors";
import { auth } from "@/lib/firebase";
import { safeNext } from "@/lib/next-path";
import { nextStep, useSession } from "@/lib/session";

/** Age comes first: someone under 18 is told so before any account, here or at Firebase, exists. */
export default function Join() {
  const t = useTranslations("auth");
  const router = useRouter();
  const { user, me, refresh } = useSession();
  const [step, setStep] = useState<"about" | "sign-in" | "young">("about");
  const [name, setName] = useState("");
  const [born, setBorn] = useState("");
  const [terms, setTerms] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { busy, error, run } = useAction();
  const heading = useRef<HTMLHeadingElement>(null);
  const attempt = (work: () => Promise<unknown>) => void run(() => work().catch((e) => { throw readable(e, t); }));

  useEffect(() => { if (me?.registered) router.replace(nextStep(me) ?? safeNext(new URLSearchParams(location.search).get("next"))); }, [me, router]);
  useEffect(() => { heading.current?.focus(); }, [step]);

  const register = async () => {
    try {
      await unwrap(api.POST("/api/v1/accounts/register", { body: { displayName: name.trim(), dateOfBirth: born, acceptTerms: terms } }));
    } catch (e) {
      // Only an existing sign-in that skipped the first screen can reach this; the server has removed it.
      if (e instanceof ApiError && e.code === "UNDER_18") { setStep("young"); await auth.signOut(); return; }
      throw e;
    }
    await refresh();
  };

  if (user === undefined || me?.registered) return <Loading />;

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
        <GoogleButton disabled={busy} run={attempt} after={register} />
        <p className="my-5 text-center text-muted">{t("or-email")}</p>
        <form className="grid gap-4" onSubmit={(e) => {
          e.preventDefault();
          attempt(async () => {
            const made = await createUserWithEmailAndPassword(auth, email.trim(), password);
            await register();
            await sendEmailVerification(made.user);
          });
        }}>
          <TextField label={t("email")} type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          <TextField label={t("password")} hint={t("password-hint")} type="password" autoComplete="new-password" required minLength={10} value={password} onChange={(e) => setPassword(e.target.value)} />
          <Problem error={error} />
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
        else if (user) attempt(register);
        else setStep("sign-in");
      }}>
        <TextField label={t("name")} autoComplete="name" required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
        <TextField label={t("born")} hint={t("born-hint")} type="date" autoComplete="bday" required min="1905-01-01" max={new Date().toISOString().slice(0, 10)} value={born} onChange={(e) => setBorn(e.target.value)} />
        <Check required checked={terms} onChange={(e) => setTerms(e.target.checked)} label={t.rich("accept", {
          terms: (c) => <Link className="link" href="/terms" target="_blank">{c}</Link>, privacy: (c) => <Link className="link" href="/privacy" target="_blank">{c}</Link>,
        })} />
        <Problem error={error} />
        <button className="btn btn-primary" disabled={busy}>{t("continue")}</button>
      </form>
      <p className="mt-6">{t("have-account")} <Link href="/sign-in" className="link inline-flex min-h-11 items-center">{t("sign-in")}</Link></p>
    </>
  );
}
