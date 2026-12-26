"use client";

import dynamic from "next/dynamic";
import { StillPlate } from "@/components/figure";
import { modeOf, type FieldKey } from "@/lib/fields";
import { use3d, useMono } from "./use-3d";

const HeroScene = dynamic(() => import("./hero-scene"), { ssr: false });

/** The full instrument. Weak devices and reduced motion keep the still plate. */
export function HeroStage({ picked, onPick, className = "" }: { picked: readonly FieldKey[]; onPick: (f: FieldKey) => void; className?: string }) {
  const { ref, show, visible, ready, onReady } = use3d();
  const mono = useMono();
  const phone = typeof window !== "undefined" && innerWidth < 760;
  return (
    <div ref={ref} className={`relative ${className}`}>
      <div className={`absolute inset-0 grid place-items-center transition-opacity duration-700 ${ready ? "opacity-0" : ""}`} style={{ perspective: 900 }}>
        <StillPlate modes={picked.map(modeOf)} className="h-[58%] w-auto max-w-[80%] [transform:rotateX(48deg)_rotateZ(-6deg)]" />
      </div>
      {show && (
        <div className={`absolute inset-0 transition-opacity duration-700 ${ready ? "" : "opacity-0"}`}>
          <HeroScene picked={picked} onPick={onPick} mono={mono} grains={phone ? 18000 : 42000} visible={visible} onReady={onReady} />
        </div>
      )}
    </div>
  );
}
