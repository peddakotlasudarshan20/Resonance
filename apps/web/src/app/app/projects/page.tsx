"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { ProjectCard } from "@/components/project-card";
import { Empty, Loading, Pager, Problem, SelectField, TextField } from "@/components/ui";
import { api, unwrap } from "@/lib/api/client";
import { useReference } from "@/lib/reference";

export default function Projects() {
  const t = useTranslations("collab");
  const reference = useReference();
  const [typed, setTyped] = useState("");
  const [q, setQ] = useState("");
  const [field, setField] = useState("");
  const [mine, setMine] = useState(false);
  const [page, setPage] = useState(0);
  useEffect(() => { const timer = setTimeout(() => { setQ(typed); setPage(0); }, 300); return () => clearTimeout(timer); }, [typed]);
  const list = useQuery({
    queryKey: ["projects", q, field, mine, page], placeholderData: keepPreviousData, refetchInterval: 15_000,
    queryFn: () => unwrap(api.GET("/api/v1/projects", { params: { query: { q: q || undefined, field: field || undefined, mine, page } } })),
  });
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3"><h1 className="title">{t("projects")}</h1><Link href="/app/projects/new" className="btn btn-primary">{t("new-project")}</Link></div>
      <fieldset className="mb-5"><legend className="sr-only">{t("which")}</legend><div className="flex flex-wrap gap-2">
        {[false, true].map((m) => <label key={String(m)} className="chip"><input type="radio" name="mine" className="sr-only" checked={mine === m} onChange={() => { setMine(m); setPage(0); }} />{m ? t("mine") : t("all")}</label>)}
      </div></fieldset>
      <form role="search" className="grid gap-4 sm:grid-cols-2" onSubmit={(e) => e.preventDefault()}>
        <TextField label={t("search-projects")} type="search" maxLength={100} value={typed} onChange={(e) => setTyped(e.target.value)} />
        <SelectField label={t("field")} value={field} onChange={(e) => { setField(e.target.value); setPage(0); }} options={[["", t("any-field")], ...(reference.data?.fields ?? []).map((f) => [f.slug, f.name] as const)]} />
      </form>
      <div className="mt-8" aria-live="polite">
        {list.error ? <Problem error={list.error} retry={() => void list.refetch()} /> : !list.data ? <Loading /> : !list.data.items!.length ? <Empty title={mine && !q && !field ? t("none-mine") : t("no-projects")}>{mine && !q && !field ? t("none-mine-text") : t("no-projects-text")}</Empty> : (
          <>
            <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {list.data.items!.map((p) => (
                <li key={p.id}><ProjectCard project={p} as="h2" /></li>
              ))}
            </ul>
            <Pager page={page} hasMore={!!list.data.hasMore} onPage={setPage} />
          </>
        )}
      </div>
    </>
  );
}
