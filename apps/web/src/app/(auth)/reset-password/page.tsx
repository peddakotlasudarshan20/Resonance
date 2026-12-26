"use client";

import { sendPasswordResetEmail } from "firebase/auth";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Problem, TextField, useAction } from "@/components/ui";
import { readable } from "@/lib/auth-errors";
import { auth } from "@/lib/firebase";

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
            // The same answer whether or not the address has an account.
            await sendPasswordResetEmail(auth, email.trim()).catch((x) => { if (x.code !== "auth/user-not-found") throw readable(x, t); });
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
