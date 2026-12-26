"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { Check, Problem, SelectField, TextField, useAction } from "@/components/ui";
import { api, unwrap } from "@/lib/api/client";
import { countries } from "@/lib/countries";
import { useReference } from "@/lib/reference";
import { useMe } from "@/lib/session";

export default function NewOrganisation() {
  const t = useTranslations("orgs");
  const router = useRouter();
  const locale = useLocale();
  const me = useMe();
  const queries = useQueryClient();
  const reference = useReference();
  const lands = useMemo(() => countries(locale), [locale]);
  // One key for this form, so a double tap or a retry on a bad network creates one organisation.
  const [key] = useState(() => crypto.randomUUID());
  const [form, setForm] = useState({ name: "", typeCode: "", country: me.profile!.location?.country ?? "IN", website: "", summary: "" });
  const { busy, error, run } = useAction();
  const set = (part: Partial<typeof form>) => setForm((f) => ({ ...f, ...part }));
  const e = error?.fields ?? {};
  return (
    <form className="mx-auto grid max-w-xl gap-5" onSubmit={(x) => { x.preventDefault(); void run(async () => {
      const org = await unwrap(api.POST("/api/v1/organisations", { body: form, params: { header: { "Idempotency-Key": key } } }));
      await queries.invalidateQueries({ queryKey: ["me"] });
      router.push(`/app/organisations/${org.slug}`);
    }); }}>
      <h1 className="title">{t("create")}</h1>
      <p className="text-muted">{t("create-text")}</p>
      <TextField label={t("name")} required minLength={2} maxLength={120} value={form.name} error={e.name} onChange={(x) => set({ name: x.target.value })} />
      <SelectField label={t("type")} required value={form.typeCode} error={e.typeCode} onChange={(x) => set({ typeCode: x.target.value })} options={[["", t("choose")], ...(reference.data?.organisationTypes ?? []).map((o) => [o.code, o.name] as const)]} />
      <SelectField label={t("country")} required value={form.country} onChange={(x) => set({ country: x.target.value })} options={lands} />
      <TextField label={t("website")} hint={t("optional")} type="url" value={form.website} error={e.website} onChange={(x) => set({ website: x.target.value })} />
      <TextField label={t("summary")} hint={t("summary-hint")} maxLength={200} value={form.summary} onChange={(x) => set({ summary: x.target.value })} />
      <Check required label={t("may-act")} />
      <Problem error={error ?? reference.error} />
      <button className="btn btn-primary" disabled={busy}>{t("create")}</button>
    </form>
  );
}
