"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useMemo, useState, type ReactNode } from "react";
import { IdentityPicker } from "@/components/identity-picker";
import { TermPicker } from "@/components/term-picker";
import { Check, Loading, Problem, SelectField, TextArea, TextField, useAction } from "@/components/ui";
import { api, unwrap, type Me, type Schemas } from "@/lib/api/client";
import { countries, languages } from "@/lib/countries";
import { toInput, type ProfileInput } from "@/lib/profile-form";
import { useReference } from "@/lib/reference";
import { useMe } from "@/lib/session";

type SectionKey = keyof ProfileInput["sections"];

export default function ProfilePage() {
  const me = useMe();
  const reference = useReference();
  if (reference.error) return <Problem error={reference.error} retry={() => void reference.refetch()} />;
  return reference.data ? <Editor me={me} reference={reference.data} /> : <Loading />;
}

function Editor({ me, reference }: { me: Me; reference: Schemas["Reference"] }) {
  const t = useTranslations("profile");
  const o = useTranslations("onboarding");
  const locale = useLocale();
  const queries = useQueryClient();
  const [form, setForm] = useState(() => toInput(me));
  const [saved, setSaved] = useState(false);
  const { busy, error, run } = useAction();
  const set = (part: Partial<ProfileInput>) => { setSaved(false); setForm((f) => ({ ...f, ...part })); };
  const lands = useMemo(() => countries(locale), [locale]);
  const tongues = useMemo(() => languages(locale).map(([id, name]) => ({ id, name })), [locale]);
  const e = error?.fields ?? {};

  const section = (key: SectionKey, children: ReactNode) => (
    <section id={String(key).toLowerCase()} className="panel scroll-mt-6">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <h2 className="heading">{t(`section-${key}`)}</h2>
        <div className="w-56"><SelectField label={t("who-sees")} value={form.sections[key] ?? "MEMBERS"} onChange={(x) => set({ sections: { ...form.sections, [key]: x.target.value } as ProfileInput["sections"] })} options={(["PUBLIC", "MEMBERS", "PRIVATE"] as const).map((v) => [v, t(`see-${v}`)] as const)} /></div>
      </div>
      <div className="grid gap-5">{children}</div>
    </section>
  );

  return (
    <form className="grid gap-6" onSubmit={(x) => { x.preventDefault(); void run(async () => { queries.setQueriesData({ queryKey: ["me"] }, await unwrap(api.PUT("/api/v1/me/profile", { body: form }))); setSaved(true); }); }}>
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="title">{t("title")}</h1><Link href={`/app/people/${me.profile!.id}`} className="btn">{t("see-mine")}</Link></div>
      <section className="panel grid gap-5">
        <div className="flex items-center gap-4">
          {form.photoUrl ? <img src={form.photoUrl} alt="" className="tilt h-20 w-20 shrink-0 rounded-full object-cover shadow-lg" /> : <div className="grid h-20 w-20 shrink-0 place-items-center rounded-full bg-raised text-2xl font-semibold text-muted">{form.displayName.charAt(0).toUpperCase()}</div>}
          <div className="w-full"><TextField label={t("photo")} hint={t("photo-hint")} type="url" value={form.photoUrl ?? ""} onChange={(x) => set({ photoUrl: x.target.value || undefined })} /></div>
        </div>
        <TextField label={t("name")} required maxLength={80} value={form.displayName} error={e.displayName} onChange={(x) => set({ displayName: x.target.value })} />
        <TextField label={t("headline")} hint={t("headline-hint")} maxLength={140} value={form.headline} error={e.headline} onChange={(x) => set({ headline: x.target.value })} />
        <TextField label={t("phone")} hint={t("phone-hint")} type="tel" maxLength={30} value={form.phone ?? ""} error={e.phone} onChange={(x) => set({ phone: x.target.value || undefined })} />
        <TermPicker label={o("fields")} options={reference.fields} value={form.fieldIds} max={8} add={{ kind: "FIELD" }} onChange={(fieldIds) => set({ fieldIds, subtopicIds: form.subtopicIds.filter((s) => fieldIds.includes(reference.subtopics.find((x) => x.id === s)?.fieldId ?? "")) })} />
        {form.fieldIds.length > 0 && <TermPicker label={t("subtopics")} options={reference.subtopics.filter((s) => form.fieldIds.includes(s.fieldId))} value={form.subtopicIds} max={20} add={{ kind: "SUBTOPIC", fieldId: form.fieldIds[0] }} onChange={(subtopicIds) => set({ subtopicIds })} />}
      </section>
      <section className="panel"><h2 className="heading">{t("roles")}</h2><p className="mt-1 mb-5 text-muted">{t("roles-hint")}</p><IdentityPicker reference={reference} value={form.identities} onChange={(identities) => set({ identities })} /></section>
      {section("SKILLS", <>
        <TermPicker label={o("skills")} options={reference.skills} value={form.skillIds} max={30} add={{ kind: "SKILL" }} onChange={(skillIds) => set({ skillIds })} />
        <TermPicker label={o("needs")} options={reference.skills} value={form.neededSkillIds} max={30} add={{ kind: "SKILL" }} onChange={(neededSkillIds) => set({ neededSkillIds })} />
        <TextArea label={t("help")} maxLength={1000} value={form.helpNeeded} onChange={(x) => set({ helpNeeded: x.target.value })} />
      </>)}
      {section("ABOUT", <>
        <TextArea label={t("curiosity")} maxLength={1000} value={form.curiosity} onChange={(x) => set({ curiosity: x.target.value })} />
        <TextArea label={t("bio")} maxLength={3000} value={form.bio} onChange={(x) => set({ bio: x.target.value })} />
      </>)}
      {section("BACKGROUND", <>
        <TextField label={t("university")} maxLength={200} value={form.university} onChange={(x) => set({ university: x.target.value })} />
        <TextField label={t("education")} maxLength={500} value={form.education} onChange={(x) => set({ education: x.target.value })} />
        <TextField label={t("affiliation")} maxLength={200} value={form.affiliation} onChange={(x) => set({ affiliation: x.target.value })} />
        <TextArea label={t("experience")} maxLength={2000} value={form.experience} onChange={(x) => set({ experience: x.target.value })} />
      </>)}
      {section("GOALS", <TextArea label={t("learning")} maxLength={1000} value={form.learningGoals} onChange={(x) => set({ learningGoals: x.target.value })} />)}
      {section("LOCATION", <>
        <SelectField label={t("country")} value={form.country ?? ""} onChange={(x) => set({ country: x.target.value || undefined })} options={[["", t("not-said")], ...lands]} />
        <TermPicker label={t("languages")} options={tongues} value={form.languages} max={10} shown={8} onChange={(l) => set({ languages: l })} />
      </>)}
      {section("AVAILABILITY", <>
        <SelectField label={t("availability")} value={form.availability ?? ""} onChange={(x) => set({ availability: x.target.value || undefined })} options={[["", t("not-said")], ...(["FEW_HOURS", "HALF_DAY", "DAY", "MORE", "NOT_NOW"] as const).map((h) => [h, t(`hours-${h}`)] as const)]} />
        <Check label={t("mentoring")} checked={form.openToMentoring ?? false} onChange={(x) => set({ openToMentoring: x.target.checked })} />
      </>)}
      <p className="panel lift flex flex-wrap items-center justify-between gap-3">{t("portfolio-hint")} <Link href="/app/publications" className="btn">{t("portfolio-link")}</Link></p>
      <section className="panel grid gap-5">
        <h2 className="heading">{t("whole")}</h2>
        <SelectField label={t("who-opens")} value={form.visibility} onChange={(x) => set({ visibility: x.target.value })} options={(["PUBLIC", "MEMBERS", "PRIVATE"] as const).map((v) => [v, t(`see-${v}`)] as const)} />
        <Check label={t("discoverable")} hint={t("discoverable-hint")} checked={form.discoverable ?? false} onChange={(x) => set({ discoverable: x.target.checked })} />
      </section>
      <div className="sticky bottom-[4.6rem] z-20 flex flex-wrap items-center gap-4 rounded-lg border bg-surface p-3 shadow-lg lg:bottom-4">
        <button className="btn btn-primary" disabled={busy}>{busy ? t("saving") : t("save")}</button>
        <span role="status">{saved && t("saved")}</span>
        <Problem error={error} />
      </div>
    </form>
  );
}
