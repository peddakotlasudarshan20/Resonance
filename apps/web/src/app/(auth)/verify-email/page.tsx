"use client";

import { sendEmailVerification } from "firebase/auth";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Loading, Problem, useAction } from "@/components/ui";
import { readable } from "@/lib/auth-errors";
import { useSession } from "@/lib/session";

export default function VerifyEmail() {
  const t = useTranslations("auth");
  const router = useRouter();
  const { user, me, refresh, leave } = useSession();
  const [note, setNote] = useState("");
  const { busy, error, run } = useAction();

  useEffect(() => {
    if (user === null) router.replace("/sign-in");
    if (me?.emailVerified) router.replace(me.onboarded ? "/app" : "/onboarding");
  }, [user, me, router]);
  // People confirm in another tab and come back to this one.
  useEffect(() => {
    const check = () => { if (document.visibilityState === "visible") void refresh(); };
    document.addEventListener("visibilitychange", check);
    return () => document.removeEventListener("visibilitychange", check);
  }, [refresh]);

  if (!user || !me) return <Loading />;
  return (
    <>
      <h1 className="title">{t("verify-title")}</h1>
      <p className="mt-4">{t.rich("verify-text", { email: user.email ?? "", b: (c) => <strong className="break-all">{c}</strong> })}</p>
      <p className="mt-2 text-muted">{t("verify-spam")}</p>
      <div className="mt-7 grid gap-3">
        <button type="button" className="btn btn-primary" disabled={busy} onClick={() => run(async () => { await refresh(); setNote(user.emailVerified ? "" : t("verify-not-yet")); })}>{t("verify-done")}</button>
        <button type="button" className="btn" disabled={busy} onClick={() => run(async () => { await sendEmailVerification(user).catch((e) => { throw readable(e, t); }); setNote(t("verify-sent")); })}>{t("verify-again")}</button>
        <button type="button" className="btn btn-quiet" onClick={() => void leave()}>{t("use-another")}</button>
      </div>
      {note && <p role="status" className="notice mt-5">{note}</p>}
      <div className="mt-4"><Problem error={error} /></div>
    </>
  );
}
