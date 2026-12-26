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
      <div className="wrap relative pt-32 pb-16 sm:pt-36">
        <div className="arrive relative z-10 mx-auto flex max-w-[60rem] flex-col items-center text-center">
          <h1 className="display shine">{t("headline")}</h1>
          <p className="mt-6 max-w-[54ch] text-[1.15rem] text-muted sm:text-[1.25rem]">{t("lead")}</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/join" className="btn btn-primary min-h-14 px-8 text-[1.1rem]">{t("join")}</Link>
            <Link href="/how-it-works" className="btn min-h-14 px-8 text-[1.1rem]">{t("story-more")}</Link>
          </div>
        </div>
        <div className="mt-10 grid items-center gap-8 lg:mt-4 lg:grid-cols-[17rem_1fr_17rem]">
          <fieldset className="relative z-10 max-lg:order-2">
            <legend className="mb-3 text-[1.1rem] font-semibold max-lg:mx-auto">{t("i-am")}</legend>
            <div className="flex flex-wrap gap-2 max-lg:justify-center lg:flex-col lg:items-start">
              {PAIRINGS.map((p, i) => (
                <label key={p.from} className="chip"><input type="radio" name="pair" className="sr-only" checked={i === at} onChange={() => setAt(i)} />{p.from}</label>
              ))}
            </div>
          </fieldset>
          <p aria-live="polite" className="relative z-10 min-h-[4.4em] text-[1.35rem] leading-snug max-lg:order-3 max-lg:mx-auto max-lg:max-w-[30ch] max-lg:text-center lg:order-3">
            {t.rich("meets", { article: /^[aeiou]/i.test(pair.to) ? "an" : "a", to: pair.to, result: pair.result, b: (c) => <strong className="text-brass-text">{c}</strong> })}
          </p>
        <div ref={ref} className="relative mx-auto aspect-square w-full max-w-[640px] max-lg:order-1 max-lg:max-h-[58vh] lg:order-2">
          {/* Without 3D the same meeting is drawn flat. */}
          <svg viewBox="0 0 200 200" aria-hidden="true" className={`absolute inset-0 h-full w-full transition-opacity duration-700 ${ready ? "opacity-0" : ""}`}>
            <circle cx="100" cy="100" r="74" fill="#0b3127" stroke="#5fd3a8" strokeOpacity=".5" />
            <path d="M58 104Q100 40 142 104" fill="none" stroke="#ffbe3d" strokeWidth="1.6" />
            <circle cx="58" cy="104" r="6" fill="#74e8bd" /><circle cx="142" cy="104" r="6" fill="#ff9db0" />
          </svg>
          {show && <div className={`absolute inset-[-7%] transition-opacity duration-700 ${ready ? "" : "opacity-0"}`}><NetworkScene pair={{ index: at, from: pair.from, to: pair.to }} visible={visible} onReady={onReady} /></div>}
          </div>
        </div>
      </div>
    </section>
  );
}
