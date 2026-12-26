"use client";

import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { LogoMark } from "@/components/logo";
import { use3d } from "@/components/three/use-3d";
import { STEPS } from "@/content/en/home";

const StoryScene = dynamic(() => import("@/components/three/story-scene"), { ssr: false });

/** The four steps. The 3D shape beside them changes with the step being read. */
export function Story() {
  const t = useTranslations("home");
  const [at, setAt] = useState(0);
  const list = useRef<HTMLOListElement>(null);
  const { ref, show, visible, ready, onReady } = use3d();
  useEffect(() => {
    const seen = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) setAt([...list.current!.children].indexOf(e.target));
    }, { rootMargin: "-60% 0px -39% 0px" });
    for (const li of list.current!.children) seen.observe(li);
    return () => seen.disconnect();
  }, []);
  return (
    <section className="midnight border-t">
      <div className="wrap grid py-16 lg:grid-cols-2 lg:gap-16 lg:py-24">
        <div className="sticky top-0 z-10 h-[40svh] self-start bg-ground pt-20 lg:h-svh lg:bg-transparent lg:py-24">
          <div ref={ref} className="relative h-full">
            <LogoMark className={`absolute inset-0 m-auto h-3/5 w-3/5 text-raised transition-opacity duration-700 ${ready ? "opacity-0" : ""}`} />
            {show && <div className={`absolute inset-0 transition-opacity duration-700 ${ready ? "" : "opacity-0"}`}><StoryScene stage={at} visible={visible} onReady={onReady} /></div>}
          </div>
        </div>
        <div>
          <h2 className="section-title max-w-[18ch] pt-8 lg:pt-[16vh]">{t("steps-title")}</h2>
          <ol ref={list} className="lg:pb-[18vh]">
            {STEPS.map((s, i) => (
              <li key={s.title} className="flex min-h-[44svh] items-center gap-5 lg:min-h-[52vh]">
                <span aria-hidden="true" className={`grid h-10 w-10 shrink-0 place-items-center self-center rounded-full border font-semibold transition-[background-color,color,transform] duration-500 ${at === i ? "scale-110 border-primary bg-primary text-on-primary" : "border-edge text-muted"}`}>{i + 1}</span>
                <div className={`transition-transform duration-500 ${at === i ? "translate-x-1.5" : ""}`}>
                  <h3 className="text-[1.3rem]">{s.title}</h3>
                  <p className="mt-2 max-w-[48ch] text-muted">{s.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
