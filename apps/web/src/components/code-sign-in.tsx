"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Problem, TextField, useAction } from "@/components/ui";
import { must, readable } from "@/lib/auth-errors";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/public-config";
import { auth } from "@/lib/supabase";

export type CodeBy = "email" | "phone";

/** Whether a text-message service is connected in Supabase. Until then no phone button is shown, because it could not work. */
export function usePhone(): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    let here = true;
    fetch(`${SUPABASE_URL}/auth/v1/settings`, { headers: { apikey: SUPABASE_KEY } })
      .then((r) => r.json()).then((s: { external?: { phone?: boolean } }) => { if (here) setOn(!!s.external?.phone); }).catch(() => undefined);
    return () => { here = false; };
  }, []);
  return on;
}

/** Ten digits are an Indian number; anything else needs its country code. */
export function international(typed: string): string | null {
  const digits = typed.replace(/\D/g, "").replace(/^0+(?=\d{10}$)/, "");
  if (typed.trim().startsWith("+")) return digits.length >= 8 && digits.length <= 15 ? `+${digits}` : null;
  return digits.length === 10 ? `+91${digits}` : digits.length === 12 && digits.startsWith("91") ? `+${digits}` : null;
}

export function CodeSignIn({ by, onBack, before }: { by: CodeBy; onBack: () => void; before?: () => void }) {
  const t = useTranslations("auth");
  const [typed, setTyped] = useState("");
  const [to, setTo] = useState("");
  const [code, setCode] = useState("");
  const [wait, setWait] = useState(0);
  const { busy, error, run } = useAction();
  useEffect(() => { if (!wait) return; const timer = setTimeout(() => setWait(wait - 1), 1000); return () => clearTimeout(timer); }, [wait]);
  const attempt = (work: () => Promise<unknown>) => run(() => work().catch((e) => { throw readable(e, t); }));

  const send = async (address: string) => {
    before?.();
    if (by === "phone") await must(auth.signInWithOtp({ phone: address }));
    else await must(auth.signInWithOtp({ email: address, options: { shouldCreateUser: false, emailRedirectTo: `${location.origin}/sign-in${location.search}` } }))
      // Said the same way whether or not the address has an account.
      .catch((e: { code?: string }) => { if (e.code !== "otp_disabled" && e.code !== "user_not_found" && e.code !== "signup_disabled") throw e; });
    setTo(address);
    setWait(60);
  };

  if (!to) {
    return (
      <>
        <h1 className="title">{t(`code-title-${by}`)}</h1>
        <p className="mt-2 mb-7 text-muted">{t(`code-lead-${by}`)}</p>
        <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); void attempt(async () => {
          const address = by === "phone" ? international(typed) : typed.trim();
          if (!address) throw { code: "phone_invalid" };
          await send(address);
        }); }}>
          {by === "phone"
            ? <TextField label={t("phone")} hint={t("phone-hint")} type="tel" autoComplete="tel" inputMode="tel" required value={typed} onChange={(e) => setTyped(e.target.value)} />
            : <TextField label={t("email")} type="email" autoComplete="email" required value={typed} onChange={(e) => setTyped(e.target.value)} />}
          <Problem error={error} />
          <button className="btn btn-primary" disabled={busy}>{busy ? t("code-sending") : t("code-send")}</button>
        </form>
        <button type="button" className="btn btn-quiet mt-3" onClick={onBack}>{t("back")}</button>
      </>
    );
  }
  return (
    <>
      <h1 className="title">{t("code-enter")}</h1>
      <p className="mt-2 mb-7">{t.rich(`code-sent-${by}`, { to, b: (c) => <strong className="break-all">{c}</strong> })}</p>
      <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); void attempt(() => must(by === "phone" ? auth.verifyOtp({ phone: to, token: code, type: "sms" }) : auth.verifyOtp({ email: to, token: code, type: "email" }))); }}>
        <TextField label={t("code")} inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6,8}" maxLength={8} required value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} />
        <Problem error={error} />
        <button className="btn btn-primary" disabled={busy || code.length < 6}>{busy ? t("signing-in") : t("sign-in")}</button>
      </form>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className="btn btn-quiet" disabled={busy || wait > 0} onClick={() => attempt(() => send(to))}>{wait > 0 ? t("code-again-in", { seconds: wait }) : t("code-again")}</button>
        <button type="button" className="btn btn-quiet" onClick={() => { setTo(""); setCode(""); }}>{t("code-change")}</button>
      </div>
    </>
  );
}

export function PhoneButton({ onClick, disabled }: { onClick: () => void; disabled?: boolean }) {
  const t = useTranslations("auth");
  if (!usePhone()) return null;
  return <button type="button" className="btn mt-3 w-full" disabled={disabled} onClick={onClick}><svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true"><path d="M7 2.500h10v19H7zM10.500 18.500h3" /></svg>{t("with-phone")}</button>;
}
