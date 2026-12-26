"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

let supported: boolean | undefined;

/** Whether this device should be asked to draw 3D at all. */
function capable(): boolean {
  if (supported !== undefined) return supported;
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  if ((nav.hardwareConcurrency ?? 8) <= 2 || (nav.deviceMemory ?? 8) <= 2 || nav.connection?.saveData) return (supported = false);
  try {
    const gl = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true }); // No graphics card: drawing on the processor would make the page itself lag.
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return (supported = gl !== null);
  } catch {
    return (supported = false);
  }
}

const query = "(prefers-reduced-motion: reduce)";
const watchMotion = (cb: () => void) => {
  const m = matchMedia(query);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};

/** Loads 3D only when it is wanted, possible, near the screen, and the page has finished its real work. */
export function use3d() {
  const ref = useRef<HTMLDivElement>(null);
  const allowed = useSyncExternalStore(watchMotion, () => !matchMedia(query).matches && capable(), () => false);
  const [visible, setVisible] = useState(false);
  const [wanted, setWanted] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!allowed || !ref.current) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const observer = new IntersectionObserver(([e]) => {
      setVisible(e!.isIntersecting);
      if (e!.isIntersecting && !timer) {
        const load = () => { timer = setTimeout(() => setWanted(true), 250); };
        if (document.readyState === "complete") load();
        else addEventListener("load", load, { once: true });
      }
    }, { rootMargin: "80px" });
    observer.observe(ref.current);
    return () => { observer.disconnect(); clearTimeout(timer); };
  }, [allowed]);

  return { ref, show: allowed && wanted, visible, ready, onReady: () => setReady(true) };
}

const watchTheme = (cb: () => void) => {
  const o = new MutationObserver(cb);
  o.observe(document.documentElement, { attributeFilter: ["data-theme"] });
  return () => o.disconnect();
};
export const useMono = () => useSyncExternalStore(watchTheme, () => document.documentElement.dataset.theme === "mono", () => false);
