"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Loading, Problem, TextField, useAction } from "@/components/ui";
import { must, readable } from "@/lib/auth-errors";
import { useSession } from "@/lib/session";
import { auth } from "@/lib/supabase";

/** The link in the "reset your password" email opens here, already signed in. */
export default function NewPassword() {
  const t = useTranslations("auth");
  const router = useRouter();
  const { user } = useSession();
  const [password, setPassword] = useState("");
  const { busy, error, run } = useAction();
  if (user === undefined) return <Loading />;
  return (
    <>
      <h1 className="title">{t("new-password-title")}</h1>
      {user === null ? (
        <>
          <p className="notice notice-danger mt-6">{t("error-expired")}</p>
          <Link href="/reset-password" className="btn btn-primary mt-6">{t("reset-title")}</Link>
        </>
      ) : (
        <form className="mt-6 grid gap-4" onSubmit={(e) => {
          e.preventDefault();
          void run(async () => {
            await must(auth.updateUser({ password })).catch((x) => { throw readable(x, t); });
            router.replace("/sign-in"); // Which sends a signed-in person on to where they belong.
          });
        }}>
          <TextField label={t("new-password")} hint={t("password-hint")} type="password" autoComplete="new-password" required minLength={10} value={password} onChange={(e) => setPassword(e.target.value)} />
          <Problem error={error} />
          <button className="btn btn-primary" disabled={busy}>{t("new-password-save")}</button>
        </form>
      )}
    </>
  );
}
