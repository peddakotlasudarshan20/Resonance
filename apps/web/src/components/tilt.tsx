import type { ReactNode } from "react";

/** A plain card surface. */
export function Tilt({ className = "", children }: { className?: string; children: ReactNode }) {
  return <div className={className}>{children}</div>;
}
