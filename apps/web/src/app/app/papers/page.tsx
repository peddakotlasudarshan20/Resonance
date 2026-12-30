"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { PaperCard } from "@/components/network/paper";
import { Empty, Loading, Pager, Problem, SelectField, TextField } from "@/components/ui";
import { usePapers } from "@/lib/network";
import { useReference } from "@/lib/reference";

export default function Papers() {
  const t = useTranslations("network");
  const reference = useReference();
  const [typed, setTyped] = useState("");
  const [f, setF] = useState({ q: "", field: "", page: 0 });
  useEffect(() => { const timer = setTimeout(() => setF((x) => (x.q === typed ? x : { ...x, q: typed, page: 0 })), 300); return () => clearTimeout(timer); }, [typed]);
  const list = usePapers(f);
  return (
    <>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3"><div><h1 className="title">{t("papers")}</h1><p className="mt-1 max-w-[62ch] text-muted">{t("papers-text")}</p></div><Link href="/app/publications" className="btn btn-primary">{t("add-paper")}</Link></div>
      <form role="search" className="grid gap-4 sm:grid-cols-2" onSubmit={(e) => e.preventDefault()}>
        <TextField label={t("search-papers")} type="search" maxLength={100} value={typed} onChange={(e) => setTyped(e.target.value)} />
        <SelectField label={t("author-field")} value={f.field} onChange={(e) => setF({ ...f, field: e.target.value, page: 0 })} options={[["", t("any-field")], ...(reference.data?.fields ?? []).map((x) => [x.slug, x.name] as const)]} />
      </form>
      <div className="mt-7" aria-live="polite">{list.error ? <Problem error={list.error} retry={() => void list.refetch()} /> : !list.data ? <Loading /> : !list.data.items.length ? <Empty title={f.q || f.field ? t("no-match") : t("no-papers")}>{!f.q && !f.field && t("no-papers-text")}</Empty>
        : <><div className="grid gap-4">{list.data.items.map((p) => <PaperCard key={p.id} paper={p} />)}</div><Pager page={f.page} hasMore={list.data.hasMore} onPage={(page) => setF({ ...f, page })} /></>}</div>
    </>
  );
}
