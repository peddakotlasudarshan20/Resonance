"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { api, unwrap } from "@/lib/api/client";
import { countryName } from "@/lib/countries";
import { Empty, Loading, Pager, Problem, TextField } from "./ui";

export function OrganisationList({ category, empty }: { category: string; empty: string }) {
  const t = useTranslations("orgs");
  const locale = useLocale();
  const [typed, setTyped] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(0);
  useEffect(() => { const timer = setTimeout(() => { setQ(typed); setPage(0); }, 300); return () => clearTimeout(timer); }, [typed]);
  const list = useQuery({ queryKey: ["organisations", category, q, page], refetchInterval: 15_000, queryFn: () => unwrap(api.GET("/api/v1/organisations", { params: { query: { category, q: q || undefined, page } } })) });
  return (
    <>
      <div className="max-w-md"><TextField label={t("search")} type="search" maxLength={100} value={typed} onChange={(e) => setTyped(e.target.value)} /></div>
      <div className="mt-8" aria-live="polite">
        {list.error ? <Problem error={list.error} retry={() => void list.refetch()} /> : !list.data ? <Loading /> : list.data.items!.length === 0 ? <Empty title={q ? t("none-match") : t("none")}>{q ? undefined : empty}</Empty> : (
          <>
            <ul className="grid gap-4 md:grid-cols-2">
              {list.data.items!.map((o) => (
                <li key={o.id} className="panel">
                  <h2 className="heading"><Link href={`/organisations/${o.slug}`} className="hover:underline">{o.name}</Link></h2>
                  <p className="text-muted">{o.typeName}, {countryName(o.country, locale)}</p>
                  {o.summary && <p className="mt-2">{o.summary}</p>}
                </li>
              ))}
            </ul>
            <Pager page={page} hasMore={!!list.data.hasMore} onPage={setPage} />
          </>
        )}
      </div>
    </>
  );
}
