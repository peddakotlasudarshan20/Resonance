"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import type { Schemas } from "@/lib/api/client";
import { groupedSkills, useReference } from "@/lib/reference";
import { TermPicker } from "./term-picker";
import { Check, Loading, Problem, SelectField, TextArea, TextField, useAction } from "./ui";

export type ProjectInput = Schemas["ProjectInput"];
export const EMPTY: ProjectInput = { title: "", problem: "", description: "", objective: "", visibility: "MEMBERS", skillIds: [] };

/** The track a project starts on when nobody chooses: the one its field usually follows. */
const usual = (r: Schemas["Reference"], fieldId?: string) => r.fields.find((f) => f.id === fieldId)?.trackCode ?? "RESEARCH";

export function ProjectForm({ start, action, onSave }: { start: ProjectInput; action: string; onSave: (p: ProjectInput) => Promise<unknown> }) {
  const t = useTranslations("collab");
  const reference = useReference();
  const [form, setForm] = useState(start);
  const { busy, error, run } = useAction();
  const set = (part: Partial<ProjectInput>) => setForm((f) => ({ ...f, ...part }));
  const e = error?.fields ?? {};
  if (!reference.data) return reference.error ? <Problem error={reference.error} retry={() => void reference.refetch()} /> : <Loading />;
  const track = reference.data.tracks.find((x) => x.code === (form.track ?? usual(reference.data, form.fieldId)))!;
  return (
    <form className="grid gap-5" onSubmit={(x) => { x.preventDefault(); void run(() => onSave({ ...form, track: track.code })); }}>
      <TextField label={t("title")} required minLength={3} maxLength={140} value={form.title} error={e.title} onChange={(x) => set({ title: x.target.value })} />
      <SelectField label={t("field")} value={form.fieldId ?? ""} onChange={(x) => set({ fieldId: x.target.value || undefined })} options={[["", t("no-field")], ...reference.data.fields.map((f) => [f.id, f.name] as const)]} />
      <div>
        <SelectField label={t("track")} hint={t("track-hint")} value={track.code} onChange={(x) => set({ track: x.target.value })} options={reference.data.tracks.map((x) => [x.code, x.name] as const)} />
        <div className="mt-3 rounded-md border bg-raised/50 p-4">
          <p className="text-muted">{track.description}.</p>
          <ol className="mt-3 flex flex-wrap gap-x-2 gap-y-2">{track.stages.map((s, i) => <li key={s.code} className="tag"><span className="text-muted tabular-nums">{i + 1}</span>{s.name}</li>)}</ol>
        </div>
        {start.track && start.track !== track.code && <p role="status" className="notice mt-3">{t("track-restart", { stage: track.stages[0]!.name })}</p>}
      </div>
      <TextArea label={t("problem")} hint={t("problem-hint")} maxLength={2000} value={form.problem} onChange={(x) => set({ problem: x.target.value })} />
      <TextArea label={t("description")} maxLength={6000} value={form.description} onChange={(x) => set({ description: x.target.value })} />
      <TextArea label={t("objective")} maxLength={2000} value={form.objective} onChange={(x) => set({ objective: x.target.value })} />
      <TermPicker label={t("skills-needed")} options={groupedSkills(reference.data, t("more-skills"))} value={form.skillIds} max={12} add={{ kind: "SKILL" }} onChange={(skillIds) => set({ skillIds })} />
      <SelectField label={t("who-sees")} hint={t("who-sees-hint")} value={form.visibility} onChange={(x) => set({ visibility: x.target.value })} options={[["MEMBERS", t("see-MEMBERS")], ["TEAM", t("see-TEAM")]]} />
      {form.visibility === "MEMBERS" && <Check label={t("industry")} hint={t("industry-hint")} checked={form.industryOpen ?? false} onChange={(x) => set({ industryOpen: x.target.checked })} />}
      <Problem error={error} />
      <button className="btn btn-primary" disabled={busy}>{action}</button>
    </form>
  );
}
