"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useRef, useSyncExternalStore } from "react";
import { SUPABASE_URL } from "@/lib/public-config";
import { Logo } from "./logo";

const LINKS = ["/how-it-works", "/fields", "/explore/researchers", "/communities", "/opportunities", "/companies", "/universities"] as const;

const KEY = `sb-${new URL(SUPABASE_URL).hostname.split(".")[0]}-auth-token`;
/** Only whether a sign-in is kept in this browser. The app itself checks it; this just shows the right button. */
const useKept = () => useSyncExternalStore((cb) => { addEventListener("storage", cb); return () => removeEventListener("storage", cb); }, () => { try { return !!localStorage.getItem(KEY); } catch { return false; } }, () => false);

export function SiteHeader() {
  const kept = useKept();
  const t = useTranslations("nav");
  const path = usePathname();
  const menu = useRef<HTMLDialogElement>(null);
  const items = LINKS.map((href) => (
    <Link key={href} href={href} aria-current={path === href ? "page" : undefined} onClick={() => menu.current?.close()}
      className="flex min-h-12 items-center whitespace-nowrap text-muted hover:text-ink aria-[current=page]:font-semibold aria-[current=page]:text-ink lg:aria-[current=page]:shadow-[inset_0_-3px_0_var(--primary)]">
      {t(href.slice(1).replace("/", "-"))}
    </Link>
  ));
  return (
    <header className={`sticky top-0 z-40 border-b ${path === "/" ? "night bg-[#070b1a]!" : "bg-ground/90 backdrop-blur-md"}`}>
      <a href="#main" className="btn skip">{t("skip")}</a>
      <div className="wrap flex min-h-[4.25rem] items-center gap-2 sm:gap-3">
        <Link href="/" className="mr-auto flex min-h-11 shrink-0 items-center"><Logo /></Link>
        <nav aria-label={t("main")} className="mr-4 hidden gap-5 xl:flex">{items}</nav>
        {kept ? <Link href="/app" className="btn btn-primary whitespace-nowrap max-sm:px-3">{t("open-app")}</Link> : <>
          <Link href="/sign-in" className="btn whitespace-nowrap max-[29rem]:hidden">{t("sign-in")}</Link>
          <Link href="/join" className="btn btn-primary whitespace-nowrap max-sm:px-3 max-[21rem]:hidden">{t("join-short")}</Link>
        </>}
        <button type="button" className="btn btn-quiet -mr-2 px-2.5 xl:hidden" onClick={() => menu.current?.showModal()}>
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
          <span className="sr-only">{t("menu")}</span>
        </button>
      </div>
      <dialog ref={menu} aria-label={t("menu")} onClick={(e) => e.target === menu.current && menu.current.close()}
        className="m-0 ml-auto h-dvh max-h-none w-[min(21rem,88vw)] border-l bg-ground p-5 text-ink backdrop:bg-black/50">
        <button type="button" className="btn btn-quiet ml-auto flex" onClick={() => menu.current?.close()}>{t("close")}</button>
        <nav aria-label={t("menu")} className="mt-2 grid text-[1.2rem] [&>a:not(.btn)]:border-b">
          {items}
          {kept ? <Link href="/app" className="btn btn-primary mt-6">{t("open-app")}</Link> : <><Link href="/join" className="btn btn-primary mt-6">{t("join")}</Link>
          <Link href="/sign-in" className="btn mt-3">{t("sign-in")}</Link></>}
        </nav>
      </dialog>
    </header>
  );
}
