"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useEffect, useState, type ReactNode } from "react";
import { MemberCard } from "@/components/member-card";
import { OpportunityCard } from "@/components/network/opportunity";
import { PaperCard } from "@/components/network/paper";
import { PostCard } from "@/components/network/post";
import { ProjectCard } from "@/components/project-card";
import { Empty, Loading, Problem, TextField } from "@/components/ui";
import { useSearch } from "@/lib/network";
import { usePhotos } from "@/lib/photos";

/** One box for everything. Each group shows its first few and leads to its own page. */
export default function SearchPage() {
  const t = useTranslations("network");
  const [typed, setTyped] = useState("");
  const [q, setQ] = useState("");
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { const first = new URLSearchParams(location.search).get("q") ?? ""; setTyped(first); setQ(first); }, []);
  useEffect(() => { const timer = setTimeout(() => { setQ(typed); history.replaceState(null, "", typed ? `?q=${encodeURIComponent(typed)}` : location.pathname); }, 300); return () => clearTimeout(timer); }, [typed]);
  const found = useSearch(q);
  const photos = usePhotos(found.data?.people);
  const d = found.data;
  const group = (key: string, href: string, list: ReactNode[], two = false) => list.length > 0 && (
    <section key={key}><div className="mb-3 flex items-center justify-between gap-3"><h2 className="heading">{t(key)}</h2><Link href={href} className="link inline-flex min-h-11 items-center">{t("see-all")}<span className="sr-only"> {t(key)}</span></Link></div><div className={`grid gap-4 ${two ? "lg:grid-cols-2" : ""}`}>{list}</div></section>
  );
  const nothing = d && Object.values(d).every((x) => !x.length);
  return (
    <>
      <h1 className="title mb-5">{t("search")}</h1>
      <form role="search" onSubmit={(e) => e.preventDefault()}><TextField label={t("search-label")} type="search" autoFocus maxLength={100} value={typed} onChange={(e) => setTyped(e.target.value)} /></form>
      <div className="mt-8 grid gap-9" aria-live="polite">
        {q.trim().length < 2 ? <p className="text-muted">{t("search-hint")}</p> : found.error ? <Problem error={found.error} retry={() => void found.refetch()} /> : !d ? <Loading /> : nothing ? <Empty title={t("no-match")}>{t("search-none")}</Empty> : <>
          {group("people", `/app/people?q=${encodeURIComponent(q)}`, d.people.map((m) => <MemberCard key={m.id} member={m} href={`/app/people/${m.id}`} photo={photos[m.id]} />), true)}
          {group("projects", "/app/projects", d.projects.map((p) => <ProjectCard key={p.id} project={p} />), true)}
          {group("opportunities", "/app/opportunities", d.opportunities.map((o) => <OpportunityCard key={o.id} item={o} member />), true)}
          {group("discussions", "/app/communities", d.posts.map((p) => <PostCard key={p.id} post={p} />))}
          {group("papers", "/app/papers", d.papers.map((p) => <PaperCard key={p.id} paper={p} />))}
          {group("organisations", "/companies", d.organisations.map((o) => <article key={o.id} className="panel"><h3 className="heading"><Link href={`/organisations/${o.slug}`} className="hover:underline">{o.name}</Link></h3><p className="text-muted">{o.typeName}</p>{o.summary && <p className="mt-1">{o.summary}</p>}</article>), true)}
        </>}
      </div>
    </>
  );
}
