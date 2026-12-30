"use client";

import dynamic from "next/dynamic";
import { StillPlate } from "@/components/figure";
import type { Mode } from "@/lib/figure";
import { use3d, useMono } from "./use-3d";

const PlateScene = dynamic(() => import("./plate-scene"), { ssr: false });

/** `twin` present means a two-plate stage; its value says whether the second plate has been driven yet. */
export function PlateStage({ modes, settle = 1, twin, className = "" }: { modes: readonly Mode[]; settle?: number; twin?: boolean; className?: string }) {
  const { ref, show, visible, ready, onReady } = use3d();
  const mono = useMono();
  const phone = typeof window !== "undefined" && innerWidth < 760;
  return (
    <div ref={ref} className={`relative ${className}`}>
      <div className={`absolute inset-0 grid place-items-center transition-opacity duration-700 ${ready ? "opacity-0" : ""}`} style={{ perspective: 900 }}>
        {twin === undefined ? (
          <StillPlate modes={modes} className="h-[74%] w-auto max-w-[86%] [transform:rotateX(38deg)_rotateZ(-6deg)]" />
        ) : (
          <div className="flex w-full items-center justify-center gap-[4%] [transform:rotateX(38deg)]">
            <StillPlate modes={modes} settle={settle} className="w-[44%]" />
            <StillPlate modes={modes} className={`w-[44%] transition-opacity duration-500 ${twin ? "" : "opacity-20"}`} />
          </div>
        )}
      </div>
      {show && (
        <div className={`absolute inset-0 transition-opacity duration-700 ${ready ? "" : "opacity-0"}`}>
          <PlateScene modes={modes} settle={settle} twin={twin} grains={phone ? 18000 : twin === undefined ? 30000 : 26000} brass={mono ? "#ffffff" : "#ffd9b0"} visible={visible} onReady={onReady} />
        </div>
      )}
    </div>
  );
}
