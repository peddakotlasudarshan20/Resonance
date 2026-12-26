"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Figure } from "@/components/figure";
import { FIELD_TEXT } from "@/content/en/fields";
import { pairText } from "@/content/en/pairs";
import { FIELDS, fieldColour, modeOf, type FieldKey } from "@/lib/fields";

export function FieldNeeds() {
  const t = useTranslations("home");
  const [field, setField] = useState<FieldKey>("biology");
  const text = FIELD_TEXT[field];
  return (
    <div className="grid gap-8 lg:grid-cols-[17rem_1fr]">
      <fieldset>
        <legend className="sr-only">{t("choose-field")}</legend>
        <div className="flex flex-wrap gap-2 lg:grid lg:gap-1">
          {FIELDS.map(({ slug, mode }) => (
            <label key={slug} className="chip lg:not-has-checked:border-transparent lg:not-has-checked:bg-transparent">
              <input type="radio" name="field" className="sr-only" checked={field === slug} onChange={() => setField(slug)} />
              <Figure modes={[mode]} className="hidden h-7 w-7 lg:block" stroke={3.4} />
              {FIELD_TEXT[slug].name}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="panel lift grid items-center gap-8 md:grid-cols-[1fr_minmax(0,20rem)]" aria-live="polite">
        <div>
          <h3 className="title" style={{ color: fieldColour(field) }}>{text.name}</h3>
          <dl className="mt-4 grid gap-4 text-[1.1rem]">
            <div><dt className="font-semibold">{t("looks-for")}</dt><dd>{text.seeks}.</dd></div>
            <div><dt className="font-semibold">{t("brings")}</dt><dd>{text.offers}.</dd></div>
          </dl>
          <ul className="mt-6 grid gap-3 border-t pt-5">
            {text.from.map((other) => (
              <li key={other} className="flex items-center gap-3">
                <Figure modes={[modeOf(field), modeOf(other)]} className="h-12 w-12 shrink-0 text-brass-text" stroke={2.2} />
                <span>{t("with", { field: FIELD_TEXT[other].name })} {pairText(field, other)}.</span>
              </li>
            ))}
          </ul>
          <Link href={`/explore/researchers?field=${field}`} className="btn mt-6">{t("see-people", { field: text.name })}</Link>
        </div>
        <Figure modes={[modeOf(field)]} className="mx-auto w-full max-w-72" colour={fieldColour(field)} stroke={1.3} title={t("figure-of", { field: text.name })} />
      </div>
    </div>
  );
}
