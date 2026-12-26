"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Loading, Problem, useAction } from "@/components/ui";
import { must, readable } from "@/lib/auth-errors";
import { nextStep, useSession } from "@/lib/session";
import { auth, pending } from "@/lib/supabase";

/** Nobody is signed in yet here: Supabase opens a session only once the address is confirmed. */
export default function VerifyEmail() {
  const t = useTranslations("auth");
  const router = useRouter();
  const { user, me } = useSession();
  const [email, setEmail] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const { busy, error, run } = useAction();

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { setEmail(pending.get()?.email ?? ""); }, []);
  useEffect(() => {
    if (user === null && email === "") router.replace("/sign-in");
    // Confirming in another tab signs this one in too.
    if (me) { const step = nextStep(me); router.replace(step === "/verify-email" ? "/sign-in" : step ?? "/app"); }
  }, [user, me, email, router]);

  if (user !== null || !email) return <Loading />;
  return (
    <>
      <h1 className="title">{t("verify-title")}</h1>
      <p className="mt-4">{t.rich("verify-text", { email, b: (c) => <strong className="break-all">{c}</strong> })}</p>
      <p className="mt-2 text-muted">{t("verify-spam")}</p>
      <div className="mt-7 grid gap-3">
        <Link href="/sign-in" className="btn btn-primary">{t("verify-done")}</Link>
        <button type="button" className="btn" disabled={busy} onClick={() => run(async () => { await must(auth.resend({ type: "signup", email, options: { emailRedirectTo: `${location.origin}/join` } })).catch((e) => { throw readable(e, t); }); setNote(t("verify-sent")); })}>{t("verify-again")}</button>
        <Link href="/join" className="btn btn-quiet" onClick={() => pending.clear()}>{t("use-another")}</Link>
      </div>
      {note && <p role="status" className="notice mt-5">{note}</p>}
      <div className="mt-4"><Problem error={error} /></div>
    </>
  );
}
