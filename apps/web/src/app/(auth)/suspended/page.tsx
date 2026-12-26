"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Loading, Problem, TextArea, useAction } from "@/components/ui";
import { api, unwrap } from "@/lib/api/client";
import { useSession } from "@/lib/session";

export default function Suspended() {
  const t = useTranslations("suspended");
  const router = useRouter();
  const { user, me, leave } = useSession();
  const queries = useQueryClient();
  const suspended = me?.status === "SUSPENDED";
  const appeals = useQuery({ queryKey: ["appeals"], enabled: suspended, queryFn: () => unwrap(api.GET("/api/v1/me/appeals")) });
  const [message, setMessage] = useState("");
  const { busy, error, run } = useAction();
  useEffect(() => { if (user === null || (me && !suspended)) router.replace(user ? "/app" : "/sign-in"); }, [user, me, suspended, router]);
  if (!suspended || !appeals.data) return appeals.error ? <Problem error={appeals.error} /> : <Loading />;
  const latest = appeals.data[0];
  return (
    <>
      <h1 className="title">{t("title")}</h1>
      <p className="mt-4">{t("text")}</p>
      <p className="notice notice-danger mt-5"><strong>{t("reason")}</strong> {me!.suspendedReason}</p>
      {latest?.status === "OPEN" ? <p role="status" className="notice mt-6">{t("waiting")}</p> : (
        <form className="mt-7 grid gap-4" onSubmit={(e) => { e.preventDefault(); void run(async () => { await unwrap(api.POST("/api/v1/me/appeals", { body: { message } })); setMessage(""); await queries.invalidateQueries({ queryKey: ["appeals"] }); }); }}>
          {latest?.status === "UPHELD" && <p className="notice"><strong>{t("last")}</strong> {latest.decision}</p>}
          <TextArea label={t("label")} hint={t("hint")} required maxLength={3000} value={message} onChange={(e) => setMessage(e.target.value)} />
          <Problem error={error} />
          <button className="btn btn-primary" disabled={busy}>{t("send")}</button>
        </form>
      )}
      <button type="button" className="btn btn-quiet mt-4" onClick={() => void leave()}>{t("sign-out")}</button>
    </>
  );
}
