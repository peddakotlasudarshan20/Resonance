"use client";

import { useTranslations } from "next-intl";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { renderSVG } from "uqr";
import { api, ApiError, setStaffToken, unwrap, type Schemas } from "@/lib/api/client";
import { Loading, Modal, Problem, TextField, useAction } from "../ui";

type Staff = {
  /** Runs a staff action. When the API wants a fresh code, asks for one and tries once more. */
  act: <T>(work: () => Promise<T>) => Promise<T>;
};
const Context = createContext<Staff | null>(null);
export const useStaff = () => useContext(Context)!;

function CodeForm({ onDone, recovery }: { onDone: (s: Schemas["Session"]) => void; recovery?: boolean }) {
  const t = useTranslations("staff");
  const [code, setCode] = useState("");
  const { busy, error, run } = useAction();
  return (
    <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); void run(async () => {
      const s = await unwrap(api.POST("/api/v1/staff/mfa/verify", { body: { code } }));
      setStaffToken(s.token);
      // Session storage ends with the tab, and the server ends the session after eight hours.
      sessionStorage.setItem("staff", s.token);
      onDone(s);
    }); }}>
      <TextField label={t("code")} hint={recovery ? t("code-hint") : undefined} inputMode={recovery ? "text" : "numeric"} autoComplete="one-time-code" required maxLength={20} autoFocus value={code} onChange={(e) => setCode(e.target.value)} />
      <Problem error={error} />
      <button className="btn btn-primary" disabled={busy}>{t("check-code")}</button>
    </form>
  );
}

function Enrol({ onDone }: { onDone: () => void }) {
  const t = useTranslations("staff");
  const [enrolment, setEnrolment] = useState<Schemas["Enrolment"] | null>(null);
  const [codes, setCodes] = useState<string[]>([]);
  const { busy, error, run } = useAction();
  if (codes.length) {
    return (
      <div className="grid gap-4"><h1 className="title">{t("recovery-title")}</h1><p>{t("recovery-text")}</p>
        <ul className="grid grid-cols-1 gap-1 rounded-md border bg-raised p-4 font-mono sm:grid-cols-2">{codes.map((c) => <li key={c}>{c}</li>)}</ul>
        <button type="button" className="btn btn-primary" onClick={onDone}>{t("recovery-saved")}</button></div>
    );
  }
  return (
    <div className="grid gap-5">
      <h1 className="title">{t("enrol-title")}</h1>
      <p>{t("enrol-text")}</p>
      {!enrolment ? <><Problem error={error} /><button type="button" className="btn btn-primary" disabled={busy} onClick={() => run(async () => setEnrolment(await unwrap(api.POST("/api/v1/staff/mfa/enrol"))))}>{t("enrol-start")}</button></> : (
        <>
          <div role="img" aria-label={t("qr")} className="mx-auto w-56 rounded-md bg-white p-2" dangerouslySetInnerHTML={{ __html: renderSVG(enrolment.uri, { border: 1 }) }} />
          <p>{t("enrol-key")} <code className="font-semibold break-all">{enrolment.secret.match(/.{1,4}/g)!.join(" ")}</code></p>
          <CodeForm onDone={(s) => setCodes(s.recoveryCodes)} />
        </>
      )}
    </div>
  );
}

export function StaffGate({ children }: { children: ReactNode }) {
  const t = useTranslations("staff");
  const [stage, setStage] = useState<"loading" | "enrol" | "code" | "open">("loading");
  const [failure, setFailure] = useState<ApiError | null>(null);
  const [asking, setAsking] = useState(false);
  const waiting = useRef<{ resolve: () => void; reject: (e: unknown) => void } | null>(null);

  useEffect(() => {
    setStaffToken(sessionStorage.getItem("staff"));
    unwrap(api.GET("/api/v1/staff/mfa")).then((s) => setStage(!s.enrolled ? "enrol" : s.sessionVerifiedAt ? "open" : "code"), setFailure);
  }, []);

  const act = useCallback(async <T,>(work: () => Promise<T>): Promise<T> => {
    try {
      return await work();
    } catch (e) {
      if (!(e instanceof ApiError) || !["MFA_AGAIN", "MFA_REQUIRED"].includes(e.code)) throw e;
      await new Promise<void>((resolve, reject) => { waiting.current = { resolve, reject }; setAsking(true); });
      return work();
    }
  }, []);

  if (failure) return <Problem error={failure} />;
  if (stage === "loading") return <Loading />;
  if (stage === "enrol") return <div className="mx-auto max-w-md"><Enrol onDone={() => setStage("open")} /></div>;
  if (stage === "code") return <div className="mx-auto grid max-w-md gap-5"><h1 className="title">{t("code-title")}</h1><p>{t("code-text")}</p><CodeForm recovery onDone={() => setStage("open")} /></div>;
  return (
    <Context.Provider value={{ act }}>
      {children}
      <Modal open={asking} title={t("again-title")} onClose={() => { setAsking(false); waiting.current?.reject(new ApiError(0, "CANCELLED", t("cancelled"))); }}>
        <p className="mb-4">{t("again-text")}</p>
        <CodeForm recovery onDone={() => { setAsking(false); waiting.current?.resolve(); }} />
      </Modal>
    </Context.Provider>
  );
}
