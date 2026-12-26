"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { Figure } from "@/components/figure";
import { PlateStage } from "@/components/three/plate";
import { FIELD_TEXT } from "@/content/en/fields";
import { pairText } from "@/content/en/pairs";
import { FIELDS, fieldColour, modeOf, type FieldKey } from "@/lib/fields";

/** The hero is the instrument itself: pick one field to tune the plate, a second to hear them together. */
export function HeroTuner() {
  const t = useTranslations("home");
  const [picked, setPicked] = useState<FieldKey[]>(["electronics", "medicine"]);
  const modes = useMemo(() => picked.map(modeOf), [picked]);
  const [a, b] = picked;

  // The third pick replaces the older of the two; the last one left cannot be removed.
  const pick = (f: FieldKey) => setPicked((p) => (p.includes(f) ? (p.length > 1 ? p.filter((x) => x !== f) : p) : [...p, f].slice(-2)));

  return (
    <section className="midnight overflow-hidden">
      <div className="wrap grid items-center gap-x-8 pt-10 pb-12 lg:grid-cols-[1.02fr_1fr] lg:pt-14">
        <div className="relative z-10">
          <h1 className="display">{t("headline")}</h1>
          <p className="mt-5 max-w-[44ch] text-[1.15rem] text-muted">{t("lead")}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/join" className="btn btn-primary">{t("join")}</Link>
            <Link href="/explore/researchers" className="btn">{t("explore")}</Link>
          </div>
        </div>
        <PlateStage modes={modes} className="mx-auto aspect-square w-full max-w-[600px] max-lg:max-h-[62vh]" />
        <div className="lg:col-span-2">
          <p aria-live="polite" className="min-h-[3.4em] max-w-[52ch] text-[1.3rem] leading-snug [font-stretch:108%]">
            {b ? (
              <><strong style={{ color: fieldColour(a!) }}>{FIELD_TEXT[a!].name}</strong> + <strong style={{ color: fieldColour(b) }}>{FIELD_TEXT[b].name}</strong>: {pairText(a!, b)}.</>
            ) : (
              <><strong style={{ color: fieldColour(a!) }}>{FIELD_TEXT[a!].name}</strong>. {t("pick-second")}</>
            )}
          </p>
          <fieldset className="mt-3">
            <legend className="mb-3 text-muted">{t("tune")}</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5 lg:grid-cols-10">
              {FIELDS.map(({ slug, mode }) => {
                const on = picked.includes(slug);
                return (
                  <button key={slug} type="button" aria-pressed={on} onClick={() => pick(slug)}
                    className="group flex min-w-0 cursor-pointer items-center gap-3 rounded-md border bg-surface px-2.5 py-1.5 sm:flex-col sm:gap-1.5 sm:px-1 sm:pt-2.5 transition-[transform,border-color] active:translate-y-px aria-pressed:border-brass aria-pressed:bg-raised"
                    style={{ color: fieldColour(slug) }}>
                    <Figure modes={[mode]} className={`h-11 w-11 sm:h-14 sm:w-14 ${on ? "" : "opacity-65 group-hover:opacity-100"}`} stroke={2.4} />
                    <span className="w-full text-start text-ink sm:text-center sm:text-[.92rem]">{FIELD_TEXT[slug].short}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>
        </div>
      </div>
    </section>
  );
}
