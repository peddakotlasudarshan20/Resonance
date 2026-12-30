"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { Ring } from "@/components/ring";

const PEOPLE = [{ name: "Asha", gives: "Statistics", needs: "Soil testing" }, { name: "Ravi", gives: "AWS", needs: "Statistics" }, { name: "Lakshmi", gives: "Soil testing", needs: "AWS" }] as const;

/** Skill Circles, tried with one's own hand: each person who says yes closes one third of the ring. */
export function CircleStory() {
  const t = useTranslations("circles");
  const [yes, setYes] = useState<string[]>([]);
  const all = yes.length === 3;
  return (
    <div className="grid items-center gap-x-14 gap-y-8 lg:grid-cols-[1.1fr_1fr]">
      <div>
        <h2 className="section-title max-w-[17ch]">{t("story-title")}</h2>
        <p className="mt-4 max-w-[54ch] text-[1.1rem] text-muted">{t("story-text")}</p>
        <ul className="mt-7 grid gap-3">
          {PEOPLE.map((p) => (
            <li key={p.name}><button type="button" aria-pressed={yes.includes(p.name)} onClick={() => setYes((y) => (y.includes(p.name) ? y.filter((n) => n !== p.name) : [...y, p.name]))}
              className="panel pressable flex w-full cursor-pointer flex-wrap items-center gap-x-4 gap-y-2 py-4! text-start aria-pressed:border-primary">
              <span className="min-w-20 font-semibold">{p.name}</span>
              <span className="flex grow flex-wrap items-center gap-x-4 gap-y-2"><span><span className="text-muted">{t("can")} </span><span className="tag tag-can">{p.gives}</span></span><span><span className="text-muted">{t("needs")} </span><span className="tag tag-need">{p.needs}</span></span></span>
              <span className="font-semibold text-brass-text">{yes.includes(p.name) ? t("said-yes") : t("say-yes")}</span>
            </button></li>
          ))}
        </ul>
      </div>
      <div className="text-center">
        <Ring seats={PEOPLE.map((p) => ({ name: p.name, joined: yes.includes(p.name) }))} closed={all} className="mx-auto w-full max-w-[24rem]" />
        <p aria-live="polite" className="mx-auto mt-3 min-h-14 max-w-[36ch] text-[1.1rem]">{all ? t("story-done") : t("story-try", { yes: yes.length })}</p>
      </div>
    </div>
  );
}
