"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";

type InstallEvent = Event & { prompt: () => Promise<unknown> };

/** Shown only when the browser says Resonance can be installed as an app. */
export function InstallApp({ className = "btn" }: { className?: string }) {
  const t = useTranslations("ui");
  const [offer, setOffer] = useState<InstallEvent | null>(null);
  useEffect(() => {
    const keep = (e: Event) => { e.preventDefault(); setOffer(e as InstallEvent); };
    const done = () => setOffer(null);
    addEventListener("beforeinstallprompt", keep);
    addEventListener("appinstalled", done);
    return () => { removeEventListener("beforeinstallprompt", keep); removeEventListener("appinstalled", done); };
  }, []);
  if (!offer) return null;
  return <button type="button" className={className} onClick={() => { void offer.prompt(); setOffer(null); }}>{t("install")}</button>;
}
