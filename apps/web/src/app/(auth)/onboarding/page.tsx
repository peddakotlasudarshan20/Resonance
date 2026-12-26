"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { IdentityPicker } from "@/components/identity-picker";
import { TermPicker } from "@/components/term-picker";
import { Loading, Problem, TextArea, useAction } from "@/components/ui";
import { api, unwrap, type Me, type Schemas } from "@/lib/api/client";
import { toInput } from "@/lib/profile-form";
import { groupedSkills, topicsOf, useReference } from "@/lib/reference";
import { safeNext } from "@/lib/next-path";
import { useSession } from "@/lib/session";

export default function Onboarding() {
  const router = useRouter();
  const { user, me } = useSession();
  const reference = useReference();
  useEffect(() => {
    if (user === null) router.replace("/sign-in");
    else if (me && (!me.registered || !me.emailVerified || me.status !== "ACTIVE")) router.replace("/sign-in");
    else if (me?.onboarded) router.replace(safeNext(new URLSearchParams(location.search).get("next")));
  }, [user, me, router]);
  if (reference.error) return <Problem error={reference.error} retry={() => void reference.refetch()} />;
  if (!me?.profile || me.onboarded || !reference.data) return <Loading />;
  return <Questions me={me} reference={reference.data} />;
}

function Questions({ me, reference }: { me: Me; reference: Schemas["Reference"] }) {
  const t = useTranslations("onboarding");
  const { refresh } = useSession();
  const [form, setForm] = useState(() => toInput(me));
  const [step, setStep] = useState(0);
  const { busy, error, run } = useAction();
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus(); }, [step]);
  const set = (part: Partial<typeof form>) => setForm((f) => ({ ...f, ...part }));
  const last = step === 3;
  const skills = groupedSkills(reference, t("more-skills"));
  return (
    <form onSubmit={(e) => {
      e.preventDefault();
      if (last) void run(async () => { await unwrap(api.PUT("/api/v1/me/profile", { body: form })); await refresh(); });
      else setStep(step + 1);
    }}>
      <p className="text-muted">{t("step", { n: step + 1 })}</p>
      <div className="mt-2 mb-6 grid grid-cols-4 gap-1.5" aria-hidden="true">{[0, 1, 2, 3].map((i) => <span key={i} className={`h-1.5 rounded-sm ${i <= step ? "bg-brass" : "bg-line"}`} />)}</div>
      <h1 ref={heading} tabIndex={-1} className="title outline-none">{t(`q${step}`)}</h1>
      <p className="mt-2 mb-6 text-muted">{t(`q${step}-hint`)}</p>
      <div className="grid gap-6">
        {step === 0 && <>
          <TermPicker label={t("fields")} options={reference.fields} value={form.fieldIds} max={8} onChange={(fieldIds) => set({ fieldIds, subtopicIds: form.subtopicIds.filter((s) => fieldIds.includes(reference.subtopics.find((x) => x.id === s)?.fieldId ?? "")) })} add={{ kind: "FIELD" }} />
          {form.fieldIds.length > 0 && <TermPicker label={t("topics")} hint={t("topics-hint")} options={topicsOf(reference, form.fieldIds)} value={form.subtopicIds} max={20} onChange={(subtopicIds) => set({ subtopicIds })} add={{ kind: "SUBTOPIC", fieldId: form.fieldIds[0] }} />}
          <TextArea label={t("curious")} hint={t("curious-hint")} maxLength={1000} value={form.curiosity} onChange={(e) => set({ curiosity: e.target.value })} />
        </>}
        {step === 1 && <TermPicker label={t("skills")} options={skills} value={form.skillIds} max={30} onChange={(skillIds) => set({ skillIds })} add={{ kind: "SKILL" }} />}
        {step === 2 && <>
          <TermPicker label={t("needs")} options={skills} value={form.neededSkillIds} max={30} onChange={(neededSkillIds) => set({ neededSkillIds })} add={{ kind: "SKILL" }} />
          <TextArea label={t("help")} hint={t("help-hint")} maxLength={1000} value={form.helpNeeded} onChange={(e) => set({ helpNeeded: e.target.value })} />
        </>}
        {step === 3 && <IdentityPicker reference={reference} value={form.identities} onChange={(identities) => set({ identities })} />}
      </div>
      <div className="mt-8 grid gap-3">
        <Problem error={error} />
        <div className="flex flex-wrap gap-3">
          {step > 0 && <button type="button" className="btn" onClick={() => setStep(step - 1)}>{t("back")}</button>}
          <button className="btn btn-primary grow" disabled={busy}>{last ? t("finish") : t("continue")}</button>
        </div>
        <p className="hint">{t("skip")}</p>
      </div>
    </form>
  );
}
