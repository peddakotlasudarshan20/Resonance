"use client";

import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { useStaff } from "@/components/staff/session";
import { AskReason, Empty, Loading, Pager, Problem, SelectField, TextField } from "@/components/ui";
import { api, unwrap, type Schemas } from "@/lib/api/client";
import { useMe } from "@/lib/session";

export default function Accounts() {
  const t = useTranslations("staff");
  const me = useMe();
  const format = useFormatter();
  const { act } = useStaff();
  const queries = useQueryClient();
  const [typed, setTyped] = useState("");
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(0);
  const [asking, setAsking] = useState<Schemas["AccountRow"] | null>(null);
  useEffect(() => { const timer = setTimeout(() => { setQ(typed); setPage(0); }, 300); return () => clearTimeout(timer); }, [typed]);
  const list = useQuery({ queryKey: ["staff", "accounts", q, status, page], placeholderData: keepPreviousData, queryFn: () => unwrap(api.GET("/api/v1/staff/accounts", { params: { query: { q: q || undefined, status: status || undefined, page } } })) });
  const suspended = asking?.status === "SUSPENDED";
  return (
    <>
      <h1 className="title mb-5">{t("accounts")}</h1>
      <div className="mb-6 grid gap-4 sm:grid-cols-[2fr_1fr]"><TextField label={t("search-accounts")} type="search" value={typed} onChange={(e) => setTyped(e.target.value)} /><SelectField label={t("status")} value={status} onChange={(e) => { setStatus(e.target.value); setPage(0); }} options={[["", t("any")], ["ACTIVE", t("ACTIVE")], ["SUSPENDED", t("SUSPENDED")]]} /></div>
      {list.error ? <Problem error={list.error} /> : !list.data ? <Loading /> : list.data.items!.length === 0 ? <Empty title={t("no-accounts")} /> : (
        <><ul>{list.data.items!.map((a) => (
          <li key={a.id} className="flex flex-wrap items-center gap-3 border-b py-3"><div className="min-w-0 grow basis-64"><strong className="break-words">{a.displayName}</strong> {a.roles && <span className="tag">{a.roles}</span>}
            <p className="break-all text-muted">{a.email}{!a.emailVerified && ` (${t("unconfirmed")})`}. {t("joined", { date: format.dateTime(new Date(a.createdAt), { dateStyle: "medium" }) })}</p>{a.suspendedReason && <p className="text-danger">{t("SUSPENDED")}: {a.suspendedReason}</p>}</div>
            {me.staffPermissions.includes("ACCOUNTS_SUSPEND") && a.id !== me.profile!.id && <button type="button" className={`btn ${a.status === "SUSPENDED" ? "" : "btn-danger"}`} onClick={() => setAsking(a)}>{a.status === "SUSPENDED" ? t("reinstate") : t("suspend")}<span className="sr-only"> {a.displayName}</span></button>}</li>
        ))}</ul><Pager page={page} hasMore={!!list.data.hasMore} onPage={setPage} /></>
      )}
      <AskReason open={asking !== null} onClose={() => setAsking(null)} danger={!suspended} title={asking ? `${suspended ? t("reinstate") : t("suspend")}: ${asking.displayName}` : ""} label={suspended ? t("reason") : t("suspend-reason")} action={suspended ? t("reinstate") : t("suspend")}
        onSubmit={async (reason) => { const at = { params: { path: { userId: asking!.id } }, body: { reason } }; await act(() => unwrap(suspended ? api.POST("/api/v1/staff/accounts/{userId}/reinstate", at) : api.POST("/api/v1/staff/accounts/{userId}/suspend", at))); await queries.invalidateQueries({ queryKey: ["staff"] }); }} />
    </>
  );
}
