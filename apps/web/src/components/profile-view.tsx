"use client";

import { useFormatter, useLocale, useTranslations } from "next-intl";
import type { ReactNode } from "react";
import type { Schemas } from "@/lib/api/client";
import { countryName, languageName } from "@/lib/countries";
import { Photo } from "./photo";
import { Signature } from "./member-card";

export function ProfileView({ profile: p, actions }: { profile: Schemas["ProfileView"]; actions?: ReactNode }) {
  const t = useTranslations("profile");
  const people = useTranslations("people");
  const works = useTranslations("publications");
  const format = useFormatter();
  const locale = useLocale();
  const month = (d: string) => format.dateTime(new Date(d), { month: "long", year: "numeric" });
  const parts: [string, string | undefined | null][] = [
    [t("curiosity"), p.about?.curiosity], [t("bio"), p.about?.bio], [t("learning"), p.goals?.learningGoals],
    [t("university"), p.background?.university], [t("education"), p.background?.education], [t("affiliation"), p.background?.affiliation], [t("experience"), p.background?.experience],
    [t("country"), p.location?.country && countryName(p.location.country, locale)],
    [t("languages"), p.location?.languages.map((l) => languageName(l, locale)).join(", ")],
    [t("availability"), p.availability?.hours && t(`hours-${p.availability.hours}`)],
  ];
  const lists: [string, Schemas["Named"][] | undefined][] = [[people("offers"), p.skills?.offers], [people("needs"), p.skills?.needs]];
  return (
    <article>
      <header className="midnight aurora flex flex-wrap items-center gap-x-6 gap-y-5 rounded-lg border p-6 sm:p-8">
        {p.photoUrl ? <Photo name={p.displayName} src={p.photoUrl} className="h-28 w-28" /> : <Signature fields={p.fields} className="h-28 w-28" />}
        <div className="min-w-0 grow basis-64">
          <h1 className="title break-words">{p.displayName}</h1>
          {p.headline && <p className="mt-1 text-[1.05rem]">{p.headline}</p>}
          {p.identities.length > 0 && <p className="mt-1 text-muted">{p.identities.map((i) => i.name).join(" · ")}</p>}
          <p className="mt-1 text-muted">{[...p.fields, ...p.subtopics].map((f) => f.name).join(", ")}</p>
        </div>
        {actions && <div className="flex w-full flex-wrap items-center gap-3">{actions}</div>}
      </header>
      {(p.badges.length > 0 || p.affiliations.length > 0) && (
        <ul className="mt-6 grid gap-2">
          {p.badges.map((b) => <li key={b.kind} className="notice border-good"><strong>{people(`badge-${b.kind}`)}, {month(b.checkedAt!)}.</strong> {b.basis}</li>)}
          {p.affiliations.map((a) => <li key={a.organisationSlug} className="notice border-good"><strong>{t("confirmed-by", { name: a.organisationName ?? "" })}, {month(a.confirmedAt!)}.</strong> {a.title}</li>)}
        </ul>
      )}
      <dl className="mt-8 grid gap-6 md:grid-cols-2">
        {lists.map(([k, v], i) => v && v.length > 0 && <div key={k} className="panel"><dt className="font-semibold">{k}</dt><dd className="mt-3 flex flex-wrap gap-2">{v.map((s) => <span key={s.id} className={`tag ${i ? "border-dashed border-edge" : "border-brass"}`}>{s.name}</span>)}</dd></div>)}
        {p.skills?.helpNeeded && <div className="md:col-span-2"><dt className="font-semibold">{t("help")}</dt><dd className="whitespace-pre-line break-words">{p.skills.helpNeeded}</dd></div>}
        {parts.map(([k, v]) => v && <div key={k} className={v.length > 90 ? "md:col-span-2" : ""}><dt className="font-semibold">{k}</dt><dd className="whitespace-pre-line break-words">{v}</dd></div>)}
        {p.availability?.openToMentoring && <div><dt className="font-semibold">{t("mentoring")}</dt><dd>{t("mentoring-yes")}</dd></div>}
      </dl>
      {p.publications.length > 0 && (
        <section className="mt-10"><h2 className="heading">{works("pubs-title")}</h2>
          <ul className="mt-3 grid gap-3">{p.publications.map((x) => (
            <li key={x.id} className="border-t pt-3 wrap-anywhere">
              <p className="font-semibold">{x.url ? <a href={x.url} target="_blank" rel="noopener noreferrer nofollow" className="link">{x.title}</a> : x.title}</p>
              <p className="text-muted">{[x.authors, x.venue, x.year].filter(Boolean).join(" · ")}</p>
            </li>
          ))}</ul>
        </section>
      )}
      {p.achievements.length > 0 && (
        <section className="mt-10"><h2 className="heading">{works("ach-title")}</h2>
          <ul className="mt-3 grid gap-3">{p.achievements.map((x) => <li key={x.id} className="border-t pt-3 wrap-anywhere"><p className="font-semibold">{x.title}{x.year ? ` (${x.year})` : ""}</p>{x.description && <p className="text-muted">{x.description}</p>}</li>)}</ul>
        </section>
      )}
    </article>
  );
}
