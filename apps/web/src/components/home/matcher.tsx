"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { use3d } from "@/components/three/use-3d";
import { PAIRINGS } from "@/content/en/home";

const NetworkScene = dynamic(() => import("@/components/three/network-scene"), { ssr: false });

/** The idea of Resonance in one move: choose who you are, and see who completes the work. */
export function Matcher() {
  const t = useTranslations("home");
  const [at, setAt] = useState(0);
  const { ref, show, visible, ready, onReady } = use3d();
  const pair = PAIRINGS[at]!;
  return (
    <section className="midnight aurora relative overflow-hidden">
      <div aria-hidden="true" className="drift" />
      <div className="wrap relative grid items-center gap-x-6 pt-10 pb-16 lg:min-h-[calc(100dvh-73px)] lg:grid-cols-[1.05fr_1fr] lg:py-10">
        <div className="arrive relative z-10">
          <h1 className="display shine">{t("headline")}</h1>
          <p className="mt-5 max-w-[46ch] text-[1.15rem] text-muted">{t("lead")}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/join" className="btn btn-primary">{t("join")}</Link>
            <Link href="/how-it-works" className="btn">{t("story-more")}</Link>
          </div>
          <fieldset className="mt-9">
            <legend className="mb-3 font-semibold">{t("i-am")}</legend>
            <div className="flex flex-wrap gap-2">
              {PAIRINGS.map((p, i) => (
                <label key={p.from} className="chip"><input type="radio" name="pair" className="sr-only" checked={i === at} onChange={() => setAt(i)} />{p.from}</label>
              ))}
            </div>
          </fieldset>
          <p aria-live="polite" className="mt-5 min-h-[3.2em] max-w-[44ch] text-[1.25rem] leading-snug">
            {t.rich("meets", { article: /^[aeiou]/i.test(pair.to) ? "an" : "a", to: pair.to, result: pair.result, b: (c) => <strong className="text-brass-text">{c}</strong> })}
          </p>
        </div>
        <div ref={ref} className="relative mx-auto aspect-square w-full max-w-[700px] max-lg:max-h-[58vh]">
          {/* Without 3D the same meeting is drawn flat. */}
          <svg viewBox="0 0 200 200" aria-hidden="true" className={`absolute inset-0 h-full w-full transition-opacity duration-700 ${ready ? "opacity-0" : ""}`}>
            <circle cx="100" cy="100" r="74" fill="#0b1633" stroke="#5f86d8" strokeOpacity=".5" />
            <path d="M58 104Q100 40 142 104" fill="none" stroke="#ffd27a" strokeWidth="1.6" />
            <circle cx="58" cy="104" r="6" fill="#5cc8f2" /><circle cx="142" cy="104" r="6" fill="#f58bb7" />
          </svg>
          {show && <div className={`absolute inset-[-7%] transition-opacity duration-700 ${ready ? "" : "opacity-0"}`}><NetworkScene pair={{ index: at, from: pair.from, to: pair.to }} visible={visible} onReady={onReady} /></div>}
        </div>
      </div>
    </section>
  );
}
