"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { PAIRINGS } from "@/content/en/home";

/** The idea of Resonance in one move: choose who you are, and see who completes the work. */
export function Matcher() {
  const t = useTranslations("home");
  const [at, setAt] = useState(0);
  const pair = PAIRINGS[at]!;
  return (
    <section className="border-b bg-surface">
      <div className="wrap grid items-start gap-12 py-16 lg:grid-cols-[1.1fr_1fr] lg:py-24">
        <div>
          <h1 className="display max-w-[18ch]">{t("headline")}</h1>
          <p className="mt-6 max-w-[52ch] text-[1.15rem] text-muted">{t("lead")}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/join" className="btn btn-primary">{t("join")}</Link>
            <Link href="/how-it-works" className="btn">{t("story-more")}</Link>
          </div>
        </div>
        <div className="panel bg-ground">
          <fieldset>
            <legend className="eyebrow mb-3">{t("i-am")}</legend>
            <div className="flex flex-wrap gap-2">
              {PAIRINGS.map((p, i) => (
                <label key={p.from} className="chip"><input type="radio" name="pair" className="sr-only" checked={i === at} onChange={() => setAt(i)} />{p.from}</label>
              ))}
            </div>
          </fieldset>
          <p aria-live="polite" className="mt-5 border-t pt-5 font-serif text-[1.35rem] leading-snug">
            {t.rich("meets", { article: /^[aeiou]/i.test(pair.to) ? "an" : "a", to: pair.to, result: pair.result, b: (c) => <strong className="text-primary">{c}</strong> })}
          </p>
        </div>
      </div>
    </section>
  );
}
