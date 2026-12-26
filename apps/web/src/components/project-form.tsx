"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import type { Schemas } from "@/lib/api/client";
import { groupedSkills, useReference } from "@/lib/reference";
import { TermPicker } from "./term-picker";
import { Loading, Problem, SelectField, TextArea, TextField, useAction } from "./ui";

export type ProjectInput = Schemas["ProjectInput"];
export const EMPTY: ProjectInput = { title: "", problem: "", description: "", objective: "", visibility: "MEMBERS", skillIds: [] };

export function ProjectForm({ start, action, onSave }: { start: ProjectInput; action: string; onSave: (p: ProjectInput) => Promise<unknown> }) {
  const t = useTranslations("collab");
  const reference = useReference();
  const [form, setForm] = useState(start);
  const { busy, error, run } = useAction();
  const set = (part: Partial<ProjectInput>) => setForm((f) => ({ ...f, ...part }));
  const e = error?.fields ?? {};
  if (!reference.data) return reference.error ? <Problem error={reference.error} retry={() => void reference.refetch()} /> : <Loading />;
  return (
    <form className="grid gap-5" onSubmit={(x) => { x.preventDefault(); void run(() => onSave(form)); }}>
      <TextField label={t("title")} required minLength={3} maxLength={140} value={form.title} error={e.title} onChange={(x) => set({ title: x.target.value })} />
      <SelectField label={t("field")} value={form.fieldId ?? ""} onChange={(x) => set({ fieldId: x.target.value || undefined })} options={[["", t("no-field")], ...reference.data.fields.map((f) => [f.id, f.name] as const)]} />
      <TextArea label={t("problem")} hint={t("problem-hint")} maxLength={2000} value={form.problem} onChange={(x) => set({ problem: x.target.value })} />
      <TextArea label={t("description")} maxLength={6000} value={form.description} onChange={(x) => set({ description: x.target.value })} />
      <TextArea label={t("objective")} maxLength={2000} value={form.objective} onChange={(x) => set({ objective: x.target.value })} />
      <TermPicker label={t("skills-needed")} options={groupedSkills(reference.data, t("more-skills"))} value={form.skillIds} max={12} add={{ kind: "SKILL" }} onChange={(skillIds) => set({ skillIds })} />
      <SelectField label={t("who-sees")} hint={t("who-sees-hint")} value={form.visibility} onChange={(x) => set({ visibility: x.target.value })} options={[["MEMBERS", t("see-MEMBERS")], ["TEAM", t("see-TEAM")]]} />
      <Problem error={error} />
      <button className="btn btn-primary" disabled={busy}>{action}</button>
    </form>
  );
}
