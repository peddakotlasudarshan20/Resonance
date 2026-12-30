"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { PlateStage } from "@/components/three/plate";
import catalogue from "@/content/en/topics.json";
import { MEETINGS } from "@/content/en/home";

/** Two fields sounding together. The figure is computed from both, and what they could do is an example. */
export function Meeting() {
  const t = useTranslations("home");
  const [a, setA] = useState("agriculture");
  const [b, setB] = useState("electronics");
  const find = (slug: string) => catalogue.fields.find((f) => f.slug === slug)!;
  const one = find(a), two = find(b);
  const modes = useMemo(() => [one, two].slice(0, a === b ? 1 : 2).map((f) => ({ n: f.mode[0]!, m: f.mode[1]! })), [one, two, a, b]);
  const known = MEETINGS.find((m) => (m.a === a && m.b === b) || (m.a === b && m.b === a));
  const pick = (label: string, value: string, set: (v: string) => void) => (
    <label><span className="field-label">{label}</span><select className="input" value={value} onChange={(e) => set(e.target.value)}>{catalogue.fields.map((f) => <option key={f.slug} value={f.slug}>{f.name}</option>)}</select></label>
  );
  return (
    <div className="grid items-center gap-x-14 gap-y-8 lg:grid-cols-[1fr_1.15fr]">
      <div>
        <h2 className="section-title">{t("meet-title")}</h2>
        <p className="mt-4 max-w-[48ch] text-muted">{t("meet-lead")}</p>
        <div className="mt-7 grid gap-4 sm:grid-cols-2">{pick(t("meet-one"), a, setA)}{pick(t("meet-two"), b, setB)}</div>
        <p key={`${a}${b}`} aria-live="polite" className="come mt-6 min-h-[5.5em] max-w-[46ch] text-[1.15rem]">{known ? known.text : a === b ? t("meet-same", { field: one.name }) : t("meet-any", { one: one.name, two: two.name })}</p>
        <div className="flex flex-wrap gap-3"><Link href={`/explore/researchers?field=${b}`} className="btn btn-primary">{t("meet-find", { field: two.name })}</Link></div>
      </div>
      <PlateStage modes={modes} className="mx-auto aspect-square w-full max-w-[34rem]" />
    </div>
  );
}
