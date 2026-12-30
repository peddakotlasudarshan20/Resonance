"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useDeferredValue, useState } from "react";
import { Figure } from "@/components/figure";
import { Empty, TextField } from "@/components/ui";
import catalogue from "@/content/en/topics.json";
import { fieldColour } from "@/lib/fields";
import { matcher } from "@/lib/filter";

const FIELDS = catalogue.fields.map((f) => ({ key: f.slug, name: f.name, mode: f.mode, href: `/explore/researchers?field=${f.slug}`, items: f.topics, param: "q" }));
const SKILLS = catalogue.skills.map((g) => ({ key: g.group, name: g.group, mode: null, href: null, items: g.skills, param: "skill" }));
type Entry = (typeof FIELDS)[number] | (typeof SKILLS)[number];

/** One heading of the index. On a phone, and on the front page, it opens and closes, because all of them together are very long. */
function Entry({ entry: e, open, onToggle, level: H }: { entry: Entry; open: boolean; onToggle: () => void; level: "h3" | "h4" }) {
  const folds = H === "h4";
  const t = useTranslations("topics");
  const id = `index-${e.key.replace(/\W+/g, "-").toLowerCase()}`;
  return (
    <article id={e.mode ? e.key : undefined} className={`scroll-mt-24 border-t py-3 break-inside-avoid ${folds ? "" : "sm:py-5"}`}>
      <H className="flex items-center gap-3 text-[1.2rem]">
        {e.mode && <span className="h-9 w-9 shrink-0" style={{ color: fieldColour(e.key) }}><Figure modes={[{ n: e.mode[0]!, m: e.mode[1]! }]} className="h-full w-full" stroke={3.4} /></span>}
        <button type="button" aria-expanded={open} aria-controls={id} onClick={onToggle} className={`flex min-h-11 grow cursor-pointer items-center justify-between gap-3 text-start ${folds ? "" : "sm:hidden"}`}>
          <span>{e.name}</span><span className="flex shrink-0 items-center gap-2 text-[.95rem] font-normal text-muted">{e.items.length}<svg viewBox="0 0 12 8" className={`h-2 w-3 ${open ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M1 1.500l5 5 5-5" /></svg></span>
        </button>
        {!folds && <span className="max-sm:hidden">{e.href ? <Link href={e.href} className="hover:underline">{e.name}</Link> : e.name}</span>}
      </H>
      <ul id={id} className={`mt-2 flex flex-wrap gap-x-4 max-sm:gap-x-2 max-sm:gap-y-2 max-sm:pb-3 ${open ? "" : folds ? "hidden" : "max-sm:hidden"}`}>
        {e.items.map((x) => <li key={x}><Link href={`/explore/researchers?${e.param}=${encodeURIComponent(x)}`} className="inline-flex min-h-7 items-center text-muted hover:text-brass-text hover:underline max-sm:min-h-11 max-sm:rounded-md max-sm:border max-sm:px-3 max-sm:text-ink">{x}</Link></li>)}
        {e.href && <li className={folds ? "" : "sm:hidden"}><Link href={e.href} className="link inline-flex min-h-11 items-center px-1">{t("everyone-in", { field: e.name })}</Link></li>}
      </ul>
    </article>
  );
}

/** The complete index: every field, topic, technology and skill that a member can choose. Each entry opens the people who have it. */
export function Catalogue({ level = "h3" }: { level?: "h3" | "h4" }) {
  const t = useTranslations("topics");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<string[]>(level === "h4" ? [] : ["computer-science", "Cloud and DevOps", "Web development"]);
  const typed = useDeferredValue(q.trim());
  const all = [...FIELDS, ...SKILLS];
  const fits = matcher(typed, all.flatMap((e) => [e.name, ...e.items]));
  const keep = (list: Entry[]) => (!typed ? list : list.map((e) => ({ ...e, items: fits(e.name) ? e.items : e.items.filter(fits) }) as Entry).filter((e) => e.items.length));
  const sections = [[t("fields"), keep(FIELDS)], [t("skills"), keep(SKILLS)]] as const;
  const H = level === "h3" ? "h2" : "h3";
  const toggle = (key: string) => setOpen((o) => (o.includes(key) ? o.filter((k) => k !== key) : [...o, key]));
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="grow sm:max-w-md"><TextField label={t("search")} type="search" maxLength={60} placeholder={t("search-example")} value={q} onChange={(e) => setQ(e.target.value)} /></div>
        {!typed && <button type="button" className={`btn ${level === "h4" ? "" : "sm:hidden"}`} onClick={() => setOpen(open.length === all.length ? [] : all.map((e) => e.key))}>{open.length === all.length ? t("close-all") : t("open-all")}</button>}
      </div>
      <div aria-live="polite">
        {sections.every(([, list]) => !list.length) && <div className="mt-8"><Empty title={t("none")}>{t("none-text")}</Empty></div>}
        {sections.map(([title, list]) => list.length > 0 && (
          <section key={title} className="mt-10">
            <H className="mb-4 text-[1.6rem]">{title}</H>
            <div className="gap-x-12 lg:columns-2">{list.map((e) => <Entry key={e.key} entry={e} level={level} open={!!typed || open.includes(e.key)} onToggle={() => toggle(e.key)} />)}</div>
          </section>
        ))}
      </div>
    </div>
  );
}
