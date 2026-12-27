"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { api, unwrap } from "@/lib/api/client";
import { usePhotos } from "@/lib/photos";
import { groupedSkills, useReference } from "@/lib/reference";
import { MemberCard } from "./member-card";
import { Empty, Loading, Pager, Problem, SelectField, TextField } from "./ui";

export function PeopleSearch({ base }: { base: string }) {
  const t = useTranslations("people");
  const reference = useReference();
  const [q, setQ] = useState("");
  const [typed, setTyped] = useState("");
  const [field, setField] = useState("");
  const [skill, setSkill] = useState("");
  const [page, setPage] = useState(0);
  // Read after mounting, so the page itself can stay static.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { const p = new URLSearchParams(location.search); setField(p.get("field") ?? ""); setSkill(p.get("skill") ?? ""); setTyped(p.get("q") ?? ""); setQ(p.get("q") ?? ""); }, []);
  useEffect(() => { const timer = setTimeout(() => { setQ(typed); setPage(0); }, 300); return () => clearTimeout(timer); }, [typed]);
  const people = useQuery({
    queryKey: ["members", q, field, skill, page], refetchInterval: 15_000, placeholderData: keepPreviousData,
    queryFn: () => unwrap(api.GET("/api/v1/members", { params: { query: { q: q || undefined, field: field || undefined, skill: skill || undefined, page } } })),
  });
  const photos = usePhotos(people.data?.items);
  const filtered = !!(q || field || skill);
  return (
    <>
      <form role="search" className="grid gap-4 sm:grid-cols-3" onSubmit={(e) => e.preventDefault()}>
        <TextField label={t("search")} type="search" value={typed} maxLength={100} onChange={(e) => setTyped(e.target.value)} />
        <SelectField label={t("field")} value={field} onChange={(e) => { setField(e.target.value); setPage(0); }} options={[["", t("any-field")], ...(reference.data?.fields ?? []).map((f) => [f.slug, f.name] as const)]} />
        <SelectField label={t("skill")} value={skill} onChange={(e) => { setSkill(e.target.value); setPage(0); }} options={[["", t("any-skill")], ...(reference.data ? groupedSkills(reference.data, t("more-skills")) : []).map((s) => [s.name, s.name, s.group] as const)]} />
      </form>
      <div className="mt-8" aria-live="polite" aria-busy={people.isPlaceholderData}>
        {people.error ? <Problem error={people.error} retry={() => void people.refetch()} /> : !people.data ? <Loading /> : people.data.items!.length === 0 ? (
          <Empty title={filtered ? t("none-match") : t("none")}>{filtered ? t("none-match-text") : t("none-text")}</Empty>
        ) : (
          <>
            <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">{people.data.items!.map((m) => <li key={m.id}><MemberCard member={m} href={`${base}/${m.id}`} photo={photos[m.id]} /></li>)}</ul>
            <Pager page={page} hasMore={!!people.data.hasMore} onPage={setPage} />
          </>
        )}
      </div>
    </>
  );
}
