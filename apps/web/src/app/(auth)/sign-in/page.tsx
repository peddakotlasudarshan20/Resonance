"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { CodeSignIn, PhoneButton, type CodeBy } from "@/components/code-sign-in";
import { GoogleButton } from "@/components/google-button";
import { Loading, Problem, Waking, TextField, useAction } from "@/components/ui";
import { must, readable } from "@/lib/auth-errors";
import { safeNext } from "@/lib/next-path";
import { nextStep, useSession } from "@/lib/session";
import { auth, GOOGLE, pending, returned } from "@/lib/supabase";

export default function SignIn() {
  const t = useTranslations("auth");
  const router = useRouter();
  const { user, me, error: meError, refresh } = useSession();
  const [by, setBy] = useState<CodeBy | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { busy, error, run } = useAction();
  // Shown until the next try. Read after mounting, because the server never sees this part of the address.
  const [came, setCame] = useState<unknown>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { if (returned) setCame(readable(returned, t)); }, [t]);
  const attempt = (work: () => Promise<unknown>) => { setCame(null); void run(() => work().catch((e) => { throw readable(e, t); })); };

  const signIn = async () => {
    const address = email.trim();
    try {
      await must(auth.signInWithPassword({ email: address, password }));
    } catch (e) {
      if ((e as { code?: string }).code !== "email_not_confirmed") throw e;
      const kept = pending.get();
      pending.set(kept?.email === address ? kept : { email: address, name: "", born: "" });
      router.push("/verify-email");
    }
  };

  // One place decides where a signed-in person goes, however they got here.
  useEffect(() => {
    if (me) router.replace(nextStep(me) ?? safeNext(new URLSearchParams(location.search).get("next")));
  }, [me, router]);

  // The password was right. What is left is fetching the account, which can take a moment when nobody has visited for a while.
  if (user && !meError) return <Loading label={t("opening")} />;

  if (user && meError?.code === "OFFLINE") return <Waking retry={() => void refresh()} />;
  if (by) return <CodeSignIn by={by} onBack={() => setBy(null)} />;

  return (
    <>
      <h1 className="title">{t("sign-in-title")}</h1>
      <p className="mt-2 mb-7 text-muted">{t("sign-in-lead")}</p>
      {GOOGLE && <>
        <GoogleButton disabled={busy} run={attempt} />
        <PhoneButton disabled={busy} onClick={() => setBy("phone")} />
        <p className="my-5 text-center text-muted">{t("or-email")}</p>
      </>}
      <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); attempt(signIn); }}>
        <TextField label={t("email")} type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <TextField label={t("password")} type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        <Problem error={error ?? meError ?? came} />
        <button className="btn btn-primary" disabled={busy}>{busy ? t("signing-in") : t("sign-in")}</button>
      </form>
      <button type="button" className="btn mt-3 w-full" disabled={busy} onClick={() => setBy("email")}>{t("with-code")}</button>
      <p className="mt-4"><Link href="/reset-password" className="link inline-flex min-h-11 items-center">{t("forgot")}</Link></p>
      <p>{t("new-here")} <Link href="/join" className="link inline-flex min-h-11 items-center">{t("join")}</Link></p>
    </>
  );
}
