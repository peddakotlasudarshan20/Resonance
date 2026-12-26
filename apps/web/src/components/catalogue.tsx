"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Figure } from "@/components/figure";
import { Empty, TextField } from "@/components/ui";
import catalogue from "@/content/en/topics.json";
import { fieldColour } from "@/lib/fields";

const Item = ({ href, children }: { href: string; children: string }) => <li><Link href={href} className="chip text-[.95rem]">{children}</Link></li>;

/** Everything a member can choose from. Each entry opens the people who have it. */
export function Catalogue() {
  const t = useTranslations("topics");
  const [q, setQ] = useState("");
  const needle = q.trim().toLowerCase();
  const keep = (heading: string, list: string[]) => (heading.toLowerCase().includes(needle) ? list : list.filter((x) => x.toLowerCase().includes(needle)));
  const fields = catalogue.fields.map((f) => ({ ...f, topics: keep(f.name, f.topics) })).filter((f) => f.topics.length);
  const skills = catalogue.skills.map((g) => ({ ...g, skills: keep(g.group, g.skills) })).filter((g) => g.skills.length);
  return (
    <div className="grid gap-12">
      <div className="max-w-xl"><TextField label={t("search")} type="search" maxLength={60} value={q} onChange={(e) => setQ(e.target.value)} /></div>
      {!fields.length && !skills.length && <Empty title={t("none")}>{t("none-text")}</Empty>}
      {fields.length > 0 && (
        <section>
          <h2 className="section-title">{t("fields")}</h2>
          <div className="mt-6 grid gap-5">
            {fields.map((f) => (
              <article key={f.slug} id={f.slug} className="panel grid scroll-mt-28 gap-4 sm:grid-cols-[5rem_minmax(0,1fr)] sm:gap-6">
                <span className="grid h-20 w-20 place-items-center rounded-md bg-raised p-2" style={{ color: fieldColour(f.slug) }}><Figure modes={[{ n: f.mode[0]!, m: f.mode[1]! }]} className="h-full w-full" stroke={2.6} /></span>
                <div>
                  <h3 className="heading"><Link href={`/explore/researchers?field=${f.slug}`} className="hover:underline">{f.name}</Link></h3>
                  <ul className="mt-3 flex flex-wrap gap-2">{f.topics.map((x) => <Item key={x} href={`/explore/researchers?q=${encodeURIComponent(x)}`}>{x}</Item>)}</ul>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
      {skills.length > 0 && (
        <section>
          <h2 className="section-title">{t("skills")}</h2>
          <div className="mt-6 grid items-start gap-5 lg:grid-cols-2">
            {skills.map((g) => (
              <article key={g.group} className="panel">
                <h3 className="heading">{g.group}</h3>
                <ul className="mt-3 flex flex-wrap gap-2">{g.skills.map((x) => <Item key={x} href={`/explore/researchers?skill=${encodeURIComponent(x)}`}>{x}</Item>)}</ul>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
