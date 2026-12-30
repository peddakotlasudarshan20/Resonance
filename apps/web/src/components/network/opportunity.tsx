"use client";

import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { call } from "@/lib/api/client";
import type { Interest, Opportunity, OpportunityKind } from "@/lib/api/network";
import { useOpportunities, useRefresh } from "@/lib/network";
import { useReference } from "@/lib/reference";
import { Empty, Loading, Modal, Pager, Problem, SelectField, TextArea, TextField, useAction } from "../ui";
import { When } from "./when";

export const OPPORTUNITY_KINDS: OpportunityKind[] = ["INTERNSHIP", "JOB", "COLLABORATION", "PROBLEM", "HACKATHON", "COMPETITION", "CONFERENCE", "TRAINING", "ANNOUNCEMENT"];

/** `member` decides what a visitor can do: someone who is not signed in is led to joining. */
export function OpportunityCard({ item: o, member }: { item: Opportunity; member: boolean }) {
  const t = useTranslations("network");
  const format = useFormatter();
  const refresh = useRefresh();
  const [open, setOpen] = useState<"answer" | "answers" | null>(null);
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);
  const { busy, error, run } = useAction();
  const answered = o.interested || sent;
  return (
    <article className="panel flex h-full flex-col wrap-anywhere">
      <p className="flex flex-wrap items-center gap-x-2 text-[.95rem] text-muted"><span className="tag tag-can">{t(`opp-${o.kind}`)}</span><When at={o.createdAt} /></p>
      <h3 className="mt-2 text-[1.2rem]">{o.title}</h3>
      <p className="text-muted"><Link href={`/organisations/${o.orgSlug}`} className="hover:underline">{o.orgName}</Link>{[o.location, o.fieldName].filter(Boolean).map((x) => `, ${x}`)}</p>
      <p className="mt-2 line-clamp-6 whitespace-pre-line">{o.body}</p>
      {o.skills.length > 0 && <ul className="mt-3 flex flex-wrap gap-1.5">{o.skills.map((s) => <li key={s} className="tag tag-need">{s}</li>)}</ul>}
      <div className="mt-auto flex flex-wrap items-center gap-3 pt-4">
        {o.canManage ? <>
          <button type="button" className="btn" onClick={() => setOpen("answers")}>{t("answers", { count: o.interestedCount ?? 0 })}</button>
          <button type="button" className="btn btn-quiet" disabled={busy} onClick={() => run(async () => { await call("DELETE", `/opportunities/${o.id}`); await refresh("opportunities", "feed"); })}>{t("remove")}</button>
        </> : !member ? <Link href={`/join?next=${encodeURIComponent("/app/opportunities")}`} className="btn btn-primary">{t("join-to-answer")}</Link>
          : answered ? <p role="status" className="text-good">{t("answered")}</p> : <button type="button" className="btn btn-primary" onClick={() => setOpen("answer")}>{t("interested")}</button>}
        {o.link && <a href={o.link} target="_blank" rel="noopener noreferrer nofollow" className="link inline-flex min-h-11 items-center">{t("details-link")}</a>}
        {o.closesOn && <span className="text-muted">{t("closes", { date: format.dateTime(new Date(o.closesOn), { dateStyle: "medium" }) })}</span>}
      </div>
      <Problem error={open ? null : error} />
      <Modal open={open === "answer"} onClose={() => setOpen(null)} title={o.title}>
        <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); void run(async () => { await call("POST", `/opportunities/${o.id}/interest`, { message }); setSent(true); setOpen(null); await refresh("opportunities"); }); }}>
          <TextArea label={t("why-you")} hint={t("why-you-hint", { name: o.orgName })} required maxLength={1000} value={message} onChange={(e) => setMessage(e.target.value)} />
          <Problem error={error} />
          <button className="btn btn-primary" disabled={busy || !message.trim()}>{t("send")}</button>
        </form>
      </Modal>
      <Modal open={open === "answers"} onClose={() => setOpen(null)} title={t("answers", { count: o.interestedCount ?? 0 })}><Answers id={o.id} /></Modal>
    </article>
  );
}

function Answers({ id }: { id: string }) {
  const t = useTranslations("network");
  const list = useQuery({ queryKey: ["opportunities", "answers", id], queryFn: () => call<Interest[]>("GET", `/opportunities/${id}/interest`) });
  if (list.error) return <Problem error={list.error} />;
  if (!list.data) return <Loading />;
  if (!list.data.length) return <p className="text-muted">{t("no-answers")}</p>;
  return <ul className="grid gap-4">{list.data.map((i) => <li key={i.userId} className="border-t pt-3 wrap-anywhere"><p className="flex flex-wrap gap-x-2"><Link href={`/app/people/${i.userId}`} className="link font-semibold">{i.name}</Link><span className="text-muted"><When at={i.createdAt} /></span></p><p className="mt-1 whitespace-pre-line">{i.message}</p></li>)}</ul>;
}

export function OpportunityList({ member, org }: { member: boolean; org?: string }) {
  const t = useTranslations("network");
  const reference = useReference();
  const [typed, setTyped] = useState("");
  const [f, setF] = useState<{ q: string; kind: string; field: string; org?: string; page: number }>({ q: "", kind: "", field: "", org, page: 0 });
  // Read after mounting, so the page itself can stay static.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { const from = new URLSearchParams(location.search).get("org"); if (from && !org) setF((x) => ({ ...x, org: from })); }, [org]);
  useEffect(() => { const timer = setTimeout(() => setF((x) => (x.q === typed ? x : { ...x, q: typed, page: 0 })), 300); return () => clearTimeout(timer); }, [typed]);
  const list = useOpportunities(f);
  return (
    <>
      {!org && <form role="search" className="grid gap-4 sm:grid-cols-3" onSubmit={(e) => e.preventDefault()}>
        <TextField label={t("search-opportunities")} type="search" maxLength={100} value={typed} onChange={(e) => setTyped(e.target.value)} />
        <SelectField label={t("kind")} value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value, page: 0 })} options={[["", t("any-kind")], ...OPPORTUNITY_KINDS.map((k) => [k, t(`opp-${k}`)] as const)]} />
        <SelectField label={t("field")} value={f.field} onChange={(e) => setF({ ...f, field: e.target.value, page: 0 })} options={[["", t("any-field")], ...(reference.data?.fields ?? []).map((x) => [x.slug, x.name] as const)]} />
      </form>}
      {!org && f.org && <button type="button" className="chip mt-4" aria-pressed="true" onClick={() => setF({ ...f, org: undefined })}>{t("only-one-org")}<svg viewBox="0 0 12 12" className="h-3 w-3" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M2 2l8 8M10 2l-8 8" /></svg></button>}
      <div className={org ? "" : "mt-7"} aria-live="polite">
        {list.error ? <Problem error={list.error} retry={() => void list.refetch()} /> : !list.data ? <Loading /> : !list.data.items.length ? <Empty title={f.q || f.kind || f.field ? t("no-match") : t("no-opportunities")}>{!f.q && !f.kind && !f.field && t("no-opportunities-text")}</Empty> : (
          <><ul className="grid grid-cols-1 gap-4 lg:grid-cols-2">{list.data.items.map((o) => <li key={o.id}><OpportunityCard item={o} member={member} /></li>)}</ul><Pager page={f.page} hasMore={list.data.hasMore} onPage={(page) => setF({ ...f, page })} /></>
        )}
      </div>
    </>
  );
}
