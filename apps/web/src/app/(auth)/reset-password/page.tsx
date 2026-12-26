"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Problem, TextField, useAction } from "@/components/ui";
import { must, readable } from "@/lib/auth-errors";
import { auth } from "@/lib/supabase";

export default function ResetPassword() {
  const t = useTranslations("auth");
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const { busy, error, run } = useAction();
  return (
    <>
      <h1 className="title">{t("reset-title")}</h1>
      {sent ? <p role="status" className="notice mt-6">{t("reset-sent")}</p> : (
        <form className="mt-6 grid gap-4" onSubmit={(e) => {
          e.preventDefault();
          void run(async () => {
            // Supabase gives the same answer whether or not the address has an account.
            await must(auth.resetPasswordForEmail(email.trim(), { redirectTo: `${location.origin}/new-password` })).catch((x) => { throw readable(x, t); });
            setSent(true);
          });
        }}>
          <TextField label={t("email")} type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          <Problem error={error} />
          <button className="btn btn-primary" disabled={busy}>{t("reset-send")}</button>
        </form>
      )}
      <Link href="/sign-in" className="link mt-5 inline-flex min-h-11 items-center">{t("back-to-sign-in")}</Link>
    </>
  );
}
