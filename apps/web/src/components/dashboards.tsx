"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { api, unwrap, type Me } from "@/lib/api/client";
import { Matches } from "./matches";
import { ProjectCard } from "./project-card";
import { StageBar } from "./stages";
import { Empty, Problem, useAction } from "./ui";

export function Invitations({ me }: { me: Me }) {
  const t = useTranslations("dashboard");
  const queries = useQueryClient();
  const { busy, error, run } = useAction();
  if (!me.invitations.length) return null;
  const answer = (id: string, path: "accept" | "decline") => run(async () => {
    await unwrap(api.POST(path === "accept" ? "/api/v1/invitations/{id}/accept" : "/api/v1/invitations/{id}/decline", { params: { path: { id } } }));
    await queries.invalidateQueries({ queryKey: ["me"] });
  });
  return (
    <ul className="grid grid-cols-1 gap-3">
      {me.invitations.map((i) => (
        <li key={i.id} className="panel flex flex-wrap items-center gap-3 border-primary">
          <p className="grow basis-60">{t.rich("invited", { name: i.organisationName, role: t(`role-${i.role}`), b: (c) => <strong>{c}</strong> })}</p>
          <button type="button" className="btn btn-primary" disabled={busy} onClick={() => answer(i.id, "accept")}>{t("accept")}</button>
          <button type="button" className="btn" disabled={busy} onClick={() => answer(i.id, "decline")}>{t("decline")}</button>
        </li>
      ))}
      <Problem error={error} />
    </ul>
  );
}

/** The projects you are on, latest first. Nothing at all until there is one: the button above already offers to start it. */
function YourProjects() {
  const t = useTranslations("dashboard");
  const mine = useQuery({ queryKey: ["projects", "", "", true, 0], refetchInterval: 30_000, queryFn: () => unwrap(api.GET("/api/v1/projects", { params: { query: { mine: true, page: 0 } } })) });
  const list = mine.data?.items ?? [];
  if (!list.length) return null;
  return (
    <section>
      <div className="mb-3 flex items-center justify-between gap-3"><h2 className="heading">{t("your-projects")}</h2>{list.length > 4 && <Link href="/app/projects" className="link inline-flex min-h-11 items-center">{t("all-projects")}</Link>}</div>
      <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">{list.slice(0, 4).map((p) => <li key={p.id}><ProjectCard project={p} /></li>)}</ul>
    </section>
  );
}

function ProfileSteps({ me }: { me: Me }) {
  const t = useTranslations("dashboard");
  const p = me.profile!;
  const steps = ([["headline", !p.headline], ["fields", !p.fields.length], ["skills", !p.skills?.offers.length], ["needs", !p.skills?.needs.length], ["identities", !p.identities.length], ["availability", !p.availability?.hours]] as const);
  const done = steps.filter(([, missing]) => !missing).length;
  if (done === steps.length) return null;
  return (
    <section className="panel">
      <h2 className="heading">{t("finish-profile")}</h2>
      <p className="mt-1 text-muted">{t("finish-why")}</p>
      <StageBar step={done} steps={steps.length} className="mt-4" />
      <ul className="mt-4 grid gap-x-6 sm:grid-cols-2">{steps.map(([k, missing]) => (
        <li key={k} className={`flex items-center gap-3 py-1.5 ${missing ? "" : "text-muted"}`}>
          <span aria-hidden="true" className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border ${missing ? "border-dashed border-need" : "border-primary bg-primary text-on-primary"}`}>{!missing && <svg viewBox="0 0 12 12" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2.500 6.500l2.500 2.500 4.500-6" /></svg>}</span>
          {t(`missing-${k}`)}{!missing && <span className="sr-only"> {t("done")}</span>}
        </li>
      ))}</ul>
      <Link href="/app/profile" className="btn btn-primary mt-4">{t("edit-profile")}</Link>
    </section>
  );
}

function Organisations({ me, category }: { me: Me; category: string }) {
  const t = useTranslations("dashboard");
  const mine = me.organisations.filter((o) => o.categoryCode === category);
  return (
    <section>
      <h2 className="heading mb-3">{t(`orgs-${category}`)}</h2>
      {mine.length === 0 ? (
        <Empty title={t(`no-orgs-${category}`)}><p>{t("no-orgs-text")}</p><Link href="/app/organisations/new" className="btn btn-primary mt-4">{t("create-org")}</Link></Empty>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {mine.map((o) => (
            <li key={o.id} className="panel">
              <h3 className="heading"><Link href={`/app/organisations/${o.slug}`} className="hover:underline">{o.name}</Link></h3>
              <p className="text-muted">{o.typeName}. {t("you-are", { role: t(`role-${o.role}`) })}</p>
              <p className={`mt-2 ${o.verified ? "text-good" : ""}`}>{o.verified ? t("verified") : t("not-verified")}</p>
              {!o.verified && ["OWNER", "ADMIN"].includes(o.role) && <Link href={`/app/organisations/${o.slug}#verification`} className="link mt-1 inline-flex min-h-11 items-center">{t("ask-verify")}</Link>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export type DashboardKind = "INDIVIDUAL" | "ACADEMIC" | "COMPANY" | "INSTITUTION" | "RESEARCH_ORG";

export function Dashboard({ me, kind }: { me: Me; kind: DashboardKind }) {
  const t = useTranslations("dashboard");
  const p = me.profile!;
  const organisation = kind === "COMPANY" || kind === "INSTITUTION" || kind === "RESEARCH_ORG";
  return (
    <div className="grid gap-9">
      {organisation && <Organisations me={me} category={kind} />}
      {kind === "ACADEMIC" && (
        <section className="panel">
          <h2 className="heading">{t("mentoring")}</h2>
          <p className="mt-1">{p.availability?.openToMentoring ? t("mentoring-on") : t("mentoring-off")}</p>
          {!p.badges.some((b) => b.kind === "FACULTY" || b.kind === "RESEARCHER") && <p className="mt-2 text-muted">{t("verify-academic")}</p>}
          <div className="mt-4 flex flex-wrap gap-3"><Link href="/app/profile#availability" className="btn">{t("change-mentoring")}</Link><Link href="/app/settings#verification" className="btn">{t("get-verified")}</Link></div>
        </section>
      )}
      <ProfileSteps me={me} />
      <YourProjects />
      <section><h2 className="heading mb-3">{organisation ? t("find-talent") : t("who-can-help")}</h2><Matches me={me} /></section>
    </div>
  );
}
