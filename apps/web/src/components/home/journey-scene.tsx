"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Figure } from "@/components/figure";
import { use3d, useMono } from "@/components/three/use-3d";
import catalogue from "@/content/en/topics.json";
import { CHAPTERS } from "@/content/en/home";

const GrainsScene = dynamic(() => import("@/components/three/grains-scene"), { ssr: false });
const EVERYTHING = [...new Set([...catalogue.skills.flatMap((g) => g.skills), ...catalogue.fields.flatMap((f) => f.topics)])].sort((a, b) => a.localeCompare(b));

/** The product itself, seen in the first second: one suggestion exactly as members get it, over the real people page. */
function Glimpse() {
  const t = useTranslations("home");
  return (
    <figure className="relative max-lg:hidden">
      <div className="screen glimpse"><Image src="/screens/people.webp" width={1280} height={800} priority alt={t("glimpse-alt")} sizes="620px" className="h-auto w-full" /></div>
      <figcaption className="come absolute -bottom-14 -left-4 w-[20rem] rounded-lg border bg-surface p-5 shadow-[0_30px_60px_-20px_#000]">
        <p className="heading font-semibold">{t("glimpse-title")}</p>
        <p className="mt-3 flex items-center justify-between gap-3"><span>{t("glimpse-need")}</span><span className="tag tag-need">AWS</span></p>
        <p className="mt-2 flex items-center justify-between gap-3"><span>{t("glimpse-can")}</span><span className="tag tag-can">AWS</span></p>
        <p className="mt-3 border-t pt-3 text-muted">{t("glimpse-why")}</p>
      </figcaption>
    </figure>
  );
}

/**
 * The front page opens on scattered grains. Scrolling gathers them into the figure of one field, joins two fields, turns
 * them into a network of people and at last into the world: the client's idea of Resonance, told by one material.
 */
export function JourneyScene() {
  const t = useTranslations("home");
  const router = useRouter();
  const [need, setNeed] = useState("");
  const [at, setAt] = useState(0);
  const story = useRef<HTMLElement>(null);
  const progress = useRef(0);
  const { ref, show, visible, ready, onReady } = use3d();
  const mono = useMono();
  useEffect(() => {
    const read = () => {
      const box = story.current!.getBoundingClientRect();
      progress.current = Math.max(0, Math.min(1, -box.top / (box.height - innerHeight))) * (CHAPTERS.length);
      setAt(Math.round(progress.current));
    };
    read();
    addEventListener("scroll", read, { passive: true });
    addEventListener("resize", read);
    return () => { removeEventListener("scroll", read); removeEventListener("resize", read); };
  }, []);
  return (
    <section ref={story} className="night lamp relative -mt-[4.3rem]">
      <div ref={ref} aria-hidden="true" className="pointer-events-none sticky top-0 h-svh overflow-hidden">
        {/* Without a graphics card, or with reduced motion, the chapter's figure is simply drawn. */}
        {!ready && <div className="absolute inset-0 grid place-items-center text-[#6f8dff] max-lg:place-items-start max-lg:justify-center max-lg:pt-20 lg:justify-end lg:pr-[8vw]">
          <Figure key={at} modes={at >= 2 ? [{ n: 1, m: 2 }, { n: 2, m: 3 }] : [{ n: 1, m: 5 }]} className={`w-[min(70vw,17rem)] lg:w-[34rem] ${at === 0 ? "opacity-35" : "opacity-70"}`} stroke={0.7} />
        </div>}
        {show && <div className={`absolute inset-0 transition-opacity duration-1000 lg:[mask-image:linear-gradient(to_right,rgb(0_0_0/.22)_36%,#000_56%)] ${ready ? "" : "opacity-0"}`}><GrainsScene progress={progress} visible={visible} mono={mono} onReady={onReady} /></div>}
        <ol className="absolute top-1/2 right-5 grid -translate-y-1/2 gap-3 max-lg:hidden">{[0, ...CHAPTERS].map((_, i) => <li key={i} className={`h-9 w-[3px] rounded-full transition-colors ${i === at ? "bg-[#ff9b52]" : "bg-[#232d4d]"}`} />)}</ol>
      </div>
      <div className="relative -mt-[100svh]">
        <div className="wrap grid min-h-svh items-end gap-10 pt-24 pb-10 lg:grid-cols-[1.02fr_1fr] lg:items-center lg:pb-14"><div>
          <h1 className="display max-w-[13ch]">{t("headline")}</h1>
          <p className="mt-5 max-w-[42ch] text-[1.14rem] text-muted">{t("lead")}</p>
          <form className="mt-8 flex max-w-[34rem] flex-wrap gap-3" onSubmit={(e) => { e.preventDefault(); router.push(`/explore/researchers${need.trim() ? `?q=${encodeURIComponent(need.trim())}` : ""}`); }}>
            <label className="grow basis-60"><span className="field-label">{t("i-need")}</span>
              <input className="input" list="everything" maxLength={60} placeholder={t("i-need-example")} value={need} onChange={(e) => setNeed(e.target.value)} />
              <datalist id="everything">{EVERYTHING.map((x) => <option key={x} value={x} />)}</datalist>
            </label>
            <button className="btn btn-primary self-end px-6 max-sm:grow">{t("find")}</button>
          </form>
          <p className="mt-4 text-muted">{t("find-note")} <Link href="/join" className="link inline-flex min-h-11 items-center">{t("join")}</Link></p>
        </div><Glimpse /></div>
        {CHAPTERS.map((c) => (
          <div key={c.title} className="wrap flex min-h-[72svh] items-end pb-14 lg:items-center lg:pb-0">
            <div className="max-w-[31rem] max-lg:rounded-lg max-lg:bg-[#070b1a]/80 max-lg:p-5">
              <h2 className="section-title">{c.title}</h2>
              <p className="mt-4 text-[1.1rem] text-muted">{c.text}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
