"use client";

import { useQueries, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import { api, unwrap, type Me, type Schemas } from "@/lib/api/client";
import { Empty, Loading, Problem, useAction } from "./ui";
import { MemberCard } from "./member-card";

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
    <ul className="grid gap-3">
      {me.invitations.map((i) => (
        <li key={i.id} className="panel flex flex-wrap items-center gap-3 border-brass">
          <p className="grow basis-60">{t.rich("invited", { name: i.organisationName, role: t(`role-${i.role}`), b: (c) => <strong>{c}</strong> })}</p>
          <button type="button" className="btn btn-primary" disabled={busy} onClick={() => answer(i.id, "accept")}>{t("accept")}</button>
          <button type="button" className="btn" disabled={busy} onClick={() => answer(i.id, "decline")}>{t("decline")}</button>
        </li>
      ))}
      <Problem error={error} />
    </ul>
  );
}

/** People who offer something this member said they need: real, and explained, before full matching exists. */
function WhoCanHelp({ me }: { me: Me }) {
  const t = useTranslations("dashboard");
  const format = useFormatter();
  const needs = me.profile!.skills?.needs.slice(0, 3) ?? [];
  const found = useQueries({ queries: needs.map((s) => ({ queryKey: ["members", "", "", s.name, 0], refetchInterval: 15_000, queryFn: () => unwrap(api.GET("/api/v1/members", { params: { query: { skill: s.name, page: 0 } } })) })) });
  if (!needs.length) return <Empty title={t("no-needs")}><Link className="link" href="/app/profile">{t("add-needs")}</Link></Empty>;
  if (found.some((f) => f.isPending)) return <Loading />;
  const failed = found.find((f) => f.error);
  if (failed) return <Problem error={failed.error} retry={() => found.forEach((f) => void f.refetch())} />;
  const people = new Map<string, { member: Schemas["MemberCard"]; skills: string[] }>();
  needs.forEach((s, i) => found[i]!.data!.items!.forEach((member) => {
    const seen = people.get(member.id);
    if (seen) seen.skills.push(s.name!);
    else people.set(member.id, { member, skills: [s.name!] });
  }));
  if (!people.size) return <Empty title={t("nobody-yet")}>{t("nobody-yet-text", { skills: format.list(needs.map((n) => n.name!)) })}</Empty>;
  const best = [...people.values()].sort((a, b) => b.skills.length - a.skills.length).slice(0, 6);
  return (
    <ul className="grid grid-cols-1 gap-x-4 gap-y-6 xl:grid-cols-2">
      {best.map(({ member, skills }) => (
        <li key={member.id} className="grid grid-rows-[auto_1fr] gap-2"><p className="text-muted">{t("because", { skills: format.list(skills), name: member.displayName, count: skills.length })}</p><MemberCard member={member} href={`/app/people/${member.id}`} /></li>
      ))}
    </ul>
  );
}

function ProfileSteps({ me }: { me: Me }) {
  const t = useTranslations("dashboard");
  const p = me.profile!;
  const missing = ([["headline", !p.headline], ["fields", !p.fields.length], ["skills", !p.skills?.offers.length], ["needs", !p.skills?.needs.length], ["identities", !p.identities.length], ["availability", !p.availability?.hours]] as const).filter(([, m]) => m);
  if (!missing.length) return null;
  return (
    <section className="panel">
      <h2 className="heading">{t("finish-profile")}</h2>
      <p className="mt-1 text-muted">{t("finish-why")}</p>
      <ul className="mt-3 grid list-disc gap-1 ps-5 marker:text-brass">{missing.map(([k]) => <li key={k}>{t(`missing-${k}`)}</li>)}</ul>
      <Link href="/app/profile" className="btn mt-4">{t("edit-profile")}</Link>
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
      <section><h2 className="heading mb-3">{organisation ? t("find-talent") : t("who-can-help")}</h2><WhoCanHelp me={me} /></section>
    </div>
  );
}
