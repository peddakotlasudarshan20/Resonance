"use client";

import dynamic from "next/dynamic";
import land from "@/components/land.json";
import { toSphere } from "./globe-data";
import { use3d, useMono } from "./use-3d";

const GlobeScene = dynamic(() => import("./globe-scene"), { ssr: false });

/** The still globe: the same dots seen from straight above 20°N 60°E, in one path. */
const STILL = (() => {
  let d = "";
  const c = Math.cos(0.35), s = Math.sin(0.35);
  for (let i = 0; i < land.length; i += 2) {
    const [x, y0, z0] = toSphere(land[i]! / 10, land[i + 1]! / 10 - 60, 1);
    const y = y0 * c - z0 * s, z = y0 * s + z0 * c;
    if (z > 0.05) d += `M${(50 + x * 46).toFixed(1)} ${(50 - y * 46).toFixed(1)}h0`;
  }
  return d;
})();

export function Globe({ className = "" }: { className?: string }) {
  const { ref, show, visible, ready, onReady } = use3d();
  const mono = useMono();
  return (
    <div ref={ref} className={`relative ${className}`}>
      <svg viewBox="0 0 100 100" aria-hidden="true" className={`absolute inset-0 h-full w-full transition-opacity duration-700 ${ready ? "opacity-0" : ""}`}>
        <circle cx="50" cy="50" r="46" fill="#0b3127" />
        <path d={STILL} stroke="var(--muted)" strokeWidth=".75" strokeLinecap="round" />
      </svg>
      {show && <div className={`absolute inset-0 transition-opacity duration-700 ${ready ? "" : "opacity-0"}`}><GlobeScene visible={visible} mono={mono} onReady={onReady} /></div>}
    </div>
  );
}
