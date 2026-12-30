"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { PlateStage } from "@/components/three/plate";
import catalogue from "@/content/en/topics.json";

const EVERYTHING = [...new Set([...catalogue.skills.flatMap((g) => g.skills), ...catalogue.fields.flatMap((f) => f.topics)])].sort((a, b) => a.localeCompare(b));

/** The product in one sentence that you complete yourself. The field you pick redraws the figure in the sand. */
export function Hero() {
  const t = useTranslations("home");
  const router = useRouter();
  const [slug, setSlug] = useState("computer-science");
  const [need, setNeed] = useState("");
  const field = catalogue.fields.find((f) => f.slug === slug)!;
  const modes = useMemo(() => [{ n: field.mode[0]!, m: field.mode[1]! }], [field]);
  return (
    <section className="wrap grid items-center gap-x-10 gap-y-8 pt-10 pb-14 lg:min-h-[min(calc(100svh-4.5rem),50rem)] lg:grid-cols-[1.15fr_1fr] lg:py-12">
      <div>
        <h1 className="display max-w-[11ch]">{t("headline")}</h1>
        <p className="mt-5 max-w-[46ch] text-[1.12rem] text-muted">{t("lead")}</p>
        <form className="mt-8 grid max-w-[36rem] gap-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); router.push(`/explore/researchers${need.trim() ? `?q=${encodeURIComponent(need.trim())}` : ""}`); }}>
          <label><span className="field-label">{t("i-work-in")}</span>
            <select className="input" value={slug} onChange={(e) => setSlug(e.target.value)}>{catalogue.fields.map((f) => <option key={f.slug} value={f.slug}>{f.name}</option>)}</select>
          </label>
          <label><span className="field-label">{t("i-need")}</span>
            <input className="input" list="everything" maxLength={60} placeholder={t("i-need-example")} value={need} onChange={(e) => setNeed(e.target.value)} />
            <datalist id="everything">{EVERYTHING.map((x) => <option key={x} value={x} />)}</datalist>
          </label>
          <button className="btn btn-primary sm:col-span-2">{t("find")}</button>
        </form>
        <p className="mt-3 text-muted">{t("find-note")}</p>
      </div>
      <figure className="min-w-0">
        <PlateStage modes={modes} className="mx-auto aspect-[5/4] w-full max-w-[19rem] sm:max-w-[26rem] lg:aspect-square lg:max-w-none" />
        <figcaption className="mx-auto mt-1 max-w-[34ch] text-center text-[.94rem] text-muted" aria-live="polite">{t("plate", { field: field.name })}</figcaption>
      </figure>
    </section>
  );
}
