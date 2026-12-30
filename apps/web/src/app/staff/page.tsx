"use client";

import { useQuery } from "@tanstack/react-query";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { Loading, Problem, TextField } from "@/components/ui";
import { api, unwrap, type Schemas } from "@/lib/api/client";
import { countryName } from "@/lib/countries";
import { toCsv } from "@/lib/csv";

const NUMBERS = ["registered", "emailConfirmed", "verifiedPeople", "activeToday", "activeLast30Days", "newInRange", "suspended", "onlineNow", "projects", "collaborations", "publications", "posts", "opportunities", "organisations", "verifiedOrganisations"] as const;

function Bars({ title, rows, empty }: { title: string; rows: Schemas["Count"][]; empty: string }) {
  const top = Math.max(1, ...rows.map((r) => r.count ?? 0));
  return (
    <section className="panel"><h2 className="heading mb-3">{title}</h2>
      {rows.length === 0 ? <p className="text-muted">{empty}</p> : <ul className="grid gap-2">{rows.slice(0, 12).map((r) => (
        <li key={r.name} className="grid grid-cols-[1fr_auto] gap-x-3"><span className="truncate">{r.name}</span><span className="tabular-nums">{r.count}</span><span aria-hidden="true" className="col-span-2 h-1.5 rounded-sm bg-raised"><span className="block h-full rounded-sm bg-primary" style={{ width: `${((r.count ?? 0) / top) * 100}%` }} /></span></li>
      ))}</ul>}
    </section>
  );
}

export default function Figures() {
  const t = useTranslations("staff");
  const locale = useLocale();
  const format = useFormatter();
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const q = useQuery({ queryKey: ["staff", "figures", from, to], queryFn: () => unwrap(api.GET("/api/v1/staff/figures", { params: { query: { from: from || undefined, to: to || undefined } } })) });
  if (q.error) return <Problem error={q.error} retry={() => void q.refetch()} />;
  if (!q.data) return <Loading />;
  const f = q.data;
  const lands = f.countries.map((c) => ({ ...c, name: c.name ? countryName(c.name, locale) : t("not-said") }));
  const days = f.registrationsByDay;
  const top = Math.max(1, ...days.map((d) => d.count ?? 0));
  const download = () => {
    const rows = [...NUMBERS.map((n) => [t("total"), t(n), f[n] ?? 0]), ...([["countries", lands], ["fields", f.fields], ["identities", f.identities], ["org-types", f.organisationTypes], ["per-day", days]] as const).flatMap(([k, list]) => list.map((r) => [t(k), r.name!, r.count ?? 0]))];
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([toCsv([[t("group"), t("item"), t("count")], ...rows])], { type: "text/csv;charset=utf-8" }));
    a.download = "resonance-figures.csv";
    a.click();
    URL.revokeObjectURL(a.href);
  };
  return (
    <div className="grid gap-6">
      <h1 className="title">{t("figures")}</h1>
      <div className="flex flex-wrap items-end gap-4"><TextField label={t("from")} type="date" value={from} onChange={(e) => setFrom(e.target.value)} /><TextField label={t("to")} type="date" value={to} onChange={(e) => setTo(e.target.value)} /><button type="button" className="btn" onClick={download}>{t("csv")}</button></div>
      <dl className="grid grid-cols-2 border-t border-l md:grid-cols-3">{NUMBERS.map((n) => <div key={n} className="flex flex-col-reverse justify-end border-r border-b bg-surface p-4"><dt className="text-muted">{t(n)}</dt><dd className="text-[1.6rem] leading-tight font-semibold tabular-nums">{format.number(f[n] ?? 0)}</dd></div>)}</dl>
      <section className="panel"><h2 className="heading mb-3">{t("per-day")}</h2>
        <div role="img" aria-label={t("per-day-label", { count: f.newInRange ?? 0 })} className="flex h-32 items-end gap-px border-b">{days.map((d) => <span key={d.name} title={`${d.name}: ${d.count}`} className="min-w-0 grow rounded-t-sm bg-primary" style={{ height: d.count ? `${Math.max(4, (d.count / top) * 100)}%` : 0 }} />)}</div>
        <p className="mt-1 flex justify-between text-muted"><span>{days[0]?.name}</span><span>{days.at(-1)?.name}</span></p></section>
      <div className="grid gap-6 md:grid-cols-2"><Bars title={t("countries")} rows={lands} empty={t("nothing")} /><Bars title={t("fields")} rows={f.fields} empty={t("nothing")} /><Bars title={t("identities")} rows={f.identities} empty={t("nothing")} /><Bars title={t("org-types")} rows={f.organisationTypes} empty={t("nothing")} /></div>
      <Bars title={t("project-stages")} rows={f.projectStages} empty={t("nothing")} />
    </div>
  );
}
