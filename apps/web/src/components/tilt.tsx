"use client";

import type { PointerEvent, ReactNode } from "react";

/** Leans towards the pointer and carries a soft light. Mouse only; the CSS switches it off for reduced motion. */
export function Tilt({ children, className = "" }: { children: ReactNode; className?: string }) {
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    const box = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - box.left) / box.width, y = (e.clientY - box.top) / box.height;
    const s = e.currentTarget.style;
    s.setProperty("--rx", `${((0.5 - y) * 7).toFixed(2)}deg`);
    s.setProperty("--ry", `${((x - 0.5) * 7).toFixed(2)}deg`);
    s.setProperty("--mx", `${(x * 100).toFixed(1)}%`);
    s.setProperty("--my", `${(y * 100).toFixed(1)}%`);
  };
  const rest = (e: PointerEvent<HTMLDivElement>) => { for (const p of ["--rx", "--ry"]) e.currentTarget.style.removeProperty(p); };
  return <div className={`tilt ${className}`} onPointerMove={move} onPointerLeave={rest}>{children}</div>;
}
