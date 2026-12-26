"use client";

import { useTranslations } from "next-intl";
import type { Schemas } from "@/lib/api/client";

/** One person can be several things. The first one chosen decides which dashboard opens. */
export function IdentityPicker({ reference, value, onChange }: { reference: Schemas["Reference"]; value: string[]; onChange: (codes: string[]) => void }) {
  const t = useTranslations("identity");
  const name = (code: string) => reference.identities.find((i) => i.code === code)?.name;
  return (
    <div className="grid gap-5">
      {reference.categories.map((c) => (
        <fieldset key={c.code}>
          <legend className="font-semibold">{c.name}</legend>
          <p className="hint mb-2">{c.description}</p>
          <div className="flex flex-wrap gap-2">
            {reference.identities.filter((i) => i.categoryCode === c.code).map((i) => {
              const on = value.includes(i.code);
              return <button key={i.code} type="button" className="chip" aria-pressed={on} disabled={!on && value.length >= 6} onClick={() => onChange(on ? value.filter((v) => v !== i.code) : [...value, i.code])}>{i.name}</button>;
            })}
          </div>
        </fieldset>
      ))}
      {value.length > 1 && (
        <fieldset>
          <legend className="field-label">{t("main")}</legend>
          <div className="flex flex-wrap gap-2">
            {value.map((code) => (
              <label key={code} className="chip"><input type="radio" name="main-identity" className="sr-only" checked={value[0] === code} onChange={() => onChange([code, ...value.filter((v) => v !== code)])} />{name(code)}</label>
            ))}
          </div>
        </fieldset>
      )}
    </div>
  );
}
