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
      <div className="wrap relative grid items-center gap-x-10 gap-y-4 pt-28 pb-14 lg:min-h-[min(100svh,56rem)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)] lg:pt-24 lg:pb-10">
        <div className="arrive relative z-10">
          <h1 className="display shine max-w-[14ch]">{t("headline")}</h1>
          <p className="mt-5 max-w-[52ch] text-[1.06rem] text-muted">{t("lead")}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/join" className="btn btn-primary px-6">{t("join")}</Link>
            <Link href="/how-it-works" className="btn px-6">{t("story-more")}</Link>
          </div>
          <fieldset className="mt-10">
            <legend className="mb-2.5 font-semibold">{t("i-am")}</legend>
            <div className="flex max-w-[34rem] flex-wrap gap-2">
              {PAIRINGS.map((p, i) => (
                <label key={p.from} className="chip text-[.95rem]"><input type="radio" name="pair" className="sr-only" checked={i === at} onChange={() => setAt(i)} />{p.from}</label>
              ))}
            </div>
          </fieldset>
          <p aria-live="polite" className="mt-5 min-h-[3.2em] max-w-[44ch] text-[1.06rem]">
            {t.rich("meets", { article: /^[aeiou]/i.test(pair.to) ? "an" : "a", to: pair.to, result: pair.result, b: (c) => <strong className="text-brass-text">{c}</strong> })}
          </p>
        </div>
        <div ref={ref} className="relative mx-auto aspect-square w-full max-w-[42rem] max-lg:max-w-[26rem]">
          {/* Without 3D the same meeting is drawn flat. */}
          <svg viewBox="0 0 200 200" aria-hidden="true" className={`absolute inset-0 h-full w-full transition-opacity duration-700 ${ready ? "opacity-0" : ""}`}>
            <circle cx="100" cy="100" r="74" fill="#0b2b50" stroke="#5fb4ea" strokeOpacity=".5" />
            <path d="M58 104Q100 40 142 104" fill="none" stroke="#ff7f9f" strokeWidth="1.6" />
            <circle cx="58" cy="104" r="6" fill="#8fd3ff" /><circle cx="142" cy="104" r="6" fill="#ffc78f" />
          </svg>
          {show && <div className={`absolute inset-[-7%] transition-opacity duration-700 ${ready ? "" : "opacity-0"}`}><NetworkScene pair={{ index: at, from: pair.from, to: pair.to }} visible={visible} onReady={onReady} /></div>}
        </div>
      </div>
    </section>
  );
}
