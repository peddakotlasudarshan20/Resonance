"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { call } from "@/lib/api/client";
import type { OpportunityKind, OrgNetwork } from "@/lib/api/network";
import { useOrgNetwork, useRefresh } from "@/lib/network";
import { groupedSkills, useReference } from "@/lib/reference";
import { TermPicker } from "../term-picker";
import { Loading, Modal, Problem, SelectField, TextArea, TextField, useAction } from "../ui";
import { OPPORTUNITY_KINDS, OpportunityList } from "./opportunity";

/** For whoever may speak for the organisation: what it offers, and which research it wants to hear about. */
export function OrganisationNetwork({ slug, verified, industry }: { slug: string; verified: boolean; industry: boolean }) {
  const t = useTranslations("network");
  const network = useOrgNetwork(slug);
  const [writing, setWriting] = useState(false);
  return (
    <>
      <section id="opportunities" className="panel scroll-mt-20">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div><h2 className="heading">{t("opportunities")}</h2><p className="text-muted">{verified ? t("followers", { count: network.data?.followers ?? 0 }) : t("verify-first")}</p></div>{verified && <button type="button" className="btn btn-primary" onClick={() => setWriting(true)}>{t("publish-one")}</button>}</div>
        {verified && <OpportunityList member org={slug} />}
      </section>
      {industry && network.data && <Areas slug={slug} data={network.data} />}
      <Modal open={writing} onClose={() => setWriting(false)} title={t("publish-one")}><OpportunityForm slug={slug} onDone={() => setWriting(false)} /></Modal>
    </>
  );
}

function Areas({ slug, data }: { slug: string; data: OrgNetwork }) {
  const t = useTranslations("network");
  const reference = useReference();
  const refresh = useRefresh();
  const [ids, setIds] = useState(() => data.fields.map((f) => f.id!));
  const [saved, setSaved] = useState(false);
  const { busy, error, run } = useAction();
  if (!reference.data) return <Loading />;
  return (
    <section className="panel">
      <h2 className="heading">{t("areas")}</h2>
      <p className="mt-1 mb-4 max-w-[62ch] text-muted">{t("areas-text")}</p>
      <TermPicker label={t("fields")} options={reference.data.fields} value={ids} max={17} onChange={(x) => { setIds(x); setSaved(false); }} />
      <Problem error={error} />
      <div className="mt-4 flex items-center gap-4"><button type="button" className="btn btn-primary" disabled={busy} onClick={() => run(async () => { await call("PUT", `/organisations/${slug}/fields`, { fieldIds: ids }); await refresh("org-network"); setSaved(true); })}>{t("save")}</button><span role="status">{saved && t("saved")}</span></div>
    </section>
  );
}

function OpportunityForm({ slug, onDone }: { slug: string; onDone: () => void }) {
  const t = useTranslations("network");
  const c = useTranslations("collab");
  const reference = useReference();
  const refresh = useRefresh();
  const [form, setForm] = useState({ kind: "INTERNSHIP" as OpportunityKind, title: "", body: "", location: "", link: "", closesOn: "", fieldId: "", skillIds: [] as string[] });
  const { busy, error, run } = useAction();
  const set = (part: Partial<typeof form>) => setForm((f) => ({ ...f, ...part }));
  if (!reference.data) return <Loading />;
  return (
    <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); void run(async () => { await call("POST", `/organisations/${slug}/opportunities`, { ...form, closesOn: form.closesOn || null, fieldId: form.fieldId || null }); await refresh("opportunities", "feed"); onDone(); }); }}>
      <SelectField label={t("kind")} value={form.kind} onChange={(e) => set({ kind: e.target.value as OpportunityKind })} options={OPPORTUNITY_KINDS.map((k) => [k, t(`opp-${k}`)] as const)} />
      <TextField label={t("title")} required minLength={3} maxLength={160} value={form.title} error={error?.fields.title} onChange={(e) => set({ title: e.target.value })} />
      <TextArea label={t("description")} required maxLength={6000} value={form.body} onChange={(e) => set({ body: e.target.value })} />
      <TextField label={t("location")} hint={t("location-hint")} maxLength={120} value={form.location} onChange={(e) => set({ location: e.target.value })} />
      <SelectField label={t("field")} value={form.fieldId} onChange={(e) => set({ fieldId: e.target.value })} options={[["", t("every-field")], ...reference.data.fields.map((f) => [f.id, f.name] as const)]} />
      <TermPicker label={c("skills-needed")} options={groupedSkills(reference.data, c("more-skills"))} value={form.skillIds} max={12} shown={12} onChange={(skillIds) => set({ skillIds })} />
      <TextField label={t("closes-on")} type="date" min={new Date().toISOString().slice(0, 10)} value={form.closesOn} onChange={(e) => set({ closesOn: e.target.value })} />
      <TextField label={t("link")} type="url" maxLength={500} value={form.link} error={error?.fields.link} onChange={(e) => set({ link: e.target.value })} />
      <Problem error={error} />
      <button className="btn btn-primary" disabled={busy}>{t("publish")}</button>
    </form>
  );
}
