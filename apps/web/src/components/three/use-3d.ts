"use client";

import type { RootState } from "@react-three/fiber";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

let supported: boolean | undefined;

/** Whether this device should be asked to draw 3D at all. */
function capable(): boolean {
  if (supported !== undefined) return supported;
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  if ((nav.hardwareConcurrency ?? 8) <= 2 || (nav.deviceMemory ?? 8) <= 2 || nav.connection?.saveData) return (supported = false);
  try {
    // Without a graphics card the processor would do the drawing, and the page itself would lag.
    // Not every browser admits to that through the flag, so the name of the renderer is checked as well.
    const gl = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true });
    const named = gl?.getExtension("WEBGL_debug_renderer_info");
    const software = !!named && /swiftshader|llvmpipe|softpipe|software|basic render/i.test(String(gl!.getParameter(named.UNMASKED_RENDERER_WEBGL)));
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return (supported = gl !== null && !software);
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

/** Lets the graphics card prepare the scene in the background. Drawing at once would freeze the page while it does. */
export function useWarm(onReady: () => void) {
  const [warm, setWarm] = useState(false);
  const onCreated = useCallback(({ gl, scene, camera, invalidate }: RootState) => {
    const go = () => { setWarm(true); invalidate(); requestAnimationFrame(() => { invalidate(); onReady(); }); };
    gl.compileAsync(scene, camera).then(go, go);
    // Ready once is ready for good; a new callback from the page must not start again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return { warm, onCreated };
}

const watchTheme = (cb: () => void) => {
  const o = new MutationObserver(cb);
  o.observe(document.documentElement, { attributeFilter: ["data-theme"] });
  return () => o.disconnect();
};
export const useMono = () => useSyncExternalStore(watchTheme, () => document.documentElement.dataset.theme === "mono", () => false);
