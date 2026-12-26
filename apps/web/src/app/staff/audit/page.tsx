"use client";

import { useQuery } from "@tanstack/react-query";
import { useFormatter, useTranslations } from "next-intl";
import { useState } from "react";
import { Empty, Loading, Pager, Problem, useAction } from "@/components/ui";
import { api, unwrap } from "@/lib/api/client";

export default function Audit() {
  const t = useTranslations("staff");
  const format = useFormatter();
  const [page, setPage] = useState(0);
  const [check, setCheck] = useState("");
  const { busy, error, run } = useAction();
  const q = useQuery({ queryKey: ["staff", "audit", page], queryFn: () => unwrap(api.GET("/api/v1/staff/audit", { params: { query: { page } } })) });
  return (
    <>
      <h1 className="title mb-2">{t("audit")}</h1><p className="mb-4 prose-width text-muted">{t("audit-text")}</p>
      <div className="mb-6 flex flex-wrap items-center gap-4"><button type="button" className="btn" disabled={busy} onClick={() => run(async () => { const r = await unwrap(api.GET("/api/v1/staff/audit/check")); setCheck(r.intact ? t("intact") : t("broken", { id: String(r.firstBrokenEntry) })); })}>{t("check-log")}</button><span role="status">{check}</span></div>
      <Problem error={error ?? q.error} />
      {!q.data ? !q.error && <Loading /> : q.data.items!.length === 0 ? <Empty title={t("nothing")} /> : (
        <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={t("audit")}><table className="w-full min-w-[46rem] text-start"><thead><tr className="border-b">{["when", "action", "subject", "reason", "actor"].map((h) => <th key={h} scope="col" className="py-2 pe-4 text-start font-semibold">{t(h)}</th>)}</tr></thead>
          <tbody>{q.data.items!.map((e) => <tr key={e.id} className="border-b align-top"><td className="py-2 pe-4 whitespace-nowrap">{format.dateTime(new Date(e.occurredAt!), { dateStyle: "medium", timeStyle: "short" })}</td><td className="py-2 pe-4">{e.action}</td><td className="py-2 pe-4">{e.targetType} <span className="text-muted">{e.targetId!.slice(0, 8)}</span></td><td className="py-2 pe-4">{e.reason} <span className="text-muted">{e.detail}</span></td><td className="py-2 text-muted">{e.actorId?.slice(0, 8) ?? t("server")}</td></tr>)}</tbody></table></div>
      )}
      {q.data && <Pager page={page} hasMore={!!q.data.hasMore} onPage={setPage} />}
    </>
  );
}
