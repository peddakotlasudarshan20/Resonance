"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Figure } from "@/components/figure";
import catalogue from "@/content/en/topics.json";
import { fieldColour } from "@/lib/fields";

/** Pick a field and see every topic in it, beside the figure that field draws. */
export function FieldExplorer() {
  const t = useTranslations("topics");
  const [at, setAt] = useState(catalogue.fields.findIndex((f) => f.slug === "computer-science"));
  const field = catalogue.fields[at]!;
  return (
    <section className="wrap py-16 lg:py-24">
      <h2 className="section-title max-w-[24ch]">{t("home-title")}</h2>
      <p className="mt-3 max-w-[60ch] text-muted">{t("home-text")}</p>
      <fieldset className="mt-8">
        <legend className="sr-only">{t("choose")}</legend>
        <div className="flex flex-wrap gap-2">
          {catalogue.fields.map((f, i) => <label key={f.slug} className="chip"><input type="radio" name="field" className="sr-only" checked={i === at} onChange={() => setAt(i)} />{f.name}</label>)}
        </div>
      </fieldset>
      <div className="panel mt-6 grid items-start gap-6 md:grid-cols-[11rem_minmax(0,1fr)] lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-10 lg:p-8" aria-live="polite">
        <div key={field.slug} className="turn-in mx-auto w-36 rounded-lg bg-raised p-4 md:w-full" style={{ color: fieldColour(field.slug) }}><Figure modes={[{ n: field.mode[0]!, m: field.mode[1]! }]} className="h-auto w-full" /></div>
        <div>
          <h3 className="text-[1.3rem]">{field.name}</h3>
          <ul className="mt-4 flex flex-wrap gap-2">{field.topics.map((x) => <li key={x} className="tag">{x}</li>)}</ul>
          <Link href={`/fields#${field.slug}`} className="btn btn-primary mt-6">{t("see-all")}</Link>
        </div>
      </div>
    </section>
  );
}
