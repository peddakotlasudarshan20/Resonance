"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useStaff } from "@/components/staff/session";
import { Empty, Loading, Pager, Problem, useAction } from "@/components/ui";
import { api, unwrap, type Schemas } from "@/lib/api/client";

export default function Terms() {
  const t = useTranslations("staff");
  const { act } = useStaff();
  const queries = useQueryClient();
  const [page, setPage] = useState(0);
  const { busy, error, run } = useAction();
  const q = useQuery({ queryKey: ["staff", "terms", page], queryFn: () => unwrap(api.GET("/api/v1/staff/terms", { params: { query: { page } } })) });
  const decide = (i: Schemas["TermItem"], path: "/api/v1/staff/terms/{kind}/{id}/approve" | "/api/v1/staff/terms/{kind}/{id}/decline") =>
    run(async () => { await act(() => unwrap(api.POST(path, { params: { path: { kind: i.kind, id: i.id } } }))); await queries.invalidateQueries({ queryKey: ["staff"] }); });
  return (
    <>
      <h1 className="title mb-2">{t("terms")}</h1><p className="mb-6 prose-width text-muted">{t("terms-text")}</p>
      <Problem error={error ?? q.error} />
      {!q.data ? !q.error && <Loading /> : q.data.items!.length === 0 ? <Empty title={t("queue-empty")} /> : (
        <ul>{q.data.items!.map((i) => (
          <li key={i.id} className="flex flex-wrap items-center gap-3 border-b py-3"><div className="grow basis-60"><strong>{i.name}</strong><p className="text-muted">{t(`term-${i.kind}`)}{i.fieldName && `, ${i.fieldName}`}{i.similar && `. ${t("similar", { name: i.similar })}`}</p></div>
            <button type="button" className="btn btn-primary" disabled={busy} onClick={() => decide(i, "/api/v1/staff/terms/{kind}/{id}/approve")}>{t("term-yes")}</button><button type="button" className="btn" disabled={busy} onClick={() => decide(i, "/api/v1/staff/terms/{kind}/{id}/decline")}>{t("term-no")}</button></li>
        ))}</ul>
      )}
      {q.data && <Pager page={page} hasMore={!!q.data.hasMore} onPage={setPage} />}
    </>
  );
}
