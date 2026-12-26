"use client";

import { useEffect, useRef, useState } from "react";
import { PlateStage } from "@/components/three/plate";
import { JOURNEY, JOURNEY_MODES } from "@/content/en/home";

/** Reading down the page drives the plate. The text is complete on its own, so nothing depends on the picture. */
export function Journey() {
  const [at, setAt] = useState(0);
  const steps = useRef<(HTMLLIElement | null)[]>([]);
  useEffect(() => {
    const seen = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) setAt(Number((e.target as HTMLElement).dataset.step));
    }, { rootMargin: "-55% 0px -35% 0px" });
    steps.current.forEach((s) => s && seen.observe(s));
    return () => seen.disconnect();
  }, []);
  const step = JOURNEY[at]!;
  return (
    <div className="grid gap-x-12 lg:grid-cols-[1.25fr_1fr]">
      <div className="sticky top-[73px] z-10 self-start overflow-x-clip max-lg:-mx-[clamp(1.1rem,4vw,2.5rem)] max-lg:bg-ground lg:top-[12vh]">
        <PlateStage modes={JOURNEY_MODES} settle={step.settle} twin={step.twin} className="aspect-[2/1] max-h-[46vh] w-full lg:aspect-[1.35/1] lg:max-h-[70vh]" />
      </div>
      <ol>
        {JOURNEY.map((s, i) => (
          <li key={s.title} data-step={i} ref={(el) => { steps.current[i] = el; }} className={`flex min-h-[58vh] flex-col justify-center transition-opacity duration-300 ${at === i ? "" : "opacity-75"}`}>
            <h3 className="title">{s.title}</h3>
            <p className="mt-3"><span className="tag border-brass text-brass-text">{s.label}</span></p>
            <p className="mt-4 max-w-[46ch] text-[1.1rem]">{s.text}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
