"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useRef } from "react";
import { Logo } from "./logo";

const LINKS = ["/how-it-works", "/explore/researchers", "/explore/projects", "/communities", "/companies", "/universities", "/opportunities"] as const;

export function SiteHeader() {
  const t = useTranslations("nav");
  const path = usePathname();
  const menu = useRef<HTMLDialogElement>(null);
  const items = LINKS.map((href) => (
    <Link key={href} href={href} aria-current={path === href ? "page" : undefined} onClick={() => menu.current?.close()}
      className="flex min-h-11 items-center rounded-sm px-2 whitespace-nowrap text-[.95rem] xl:px-1.5 2xl:px-2 text-muted hover:text-ink aria-[current=page]:text-ink aria-[current=page]:underline aria-[current=page]:decoration-brass aria-[current=page]:decoration-2 aria-[current=page]:underline-offset-8">
      {t(href.slice(1).replace("/", "-"))}
    </Link>
  ));
  return (
    <header className="midnight glass-bar sticky top-0 z-40 border-b">
      <a href="#main" className="btn skip">{t("skip")}</a>
      <div className="wrap max-w-[1360px] flex min-h-[72px] items-center gap-2 sm:gap-3">
        <Link href="/" className="mr-auto shrink-0 flex min-h-11 items-center xl:mr-4"><Logo /></Link>
        <nav aria-label={t("main")} className="mr-auto hidden xl:flex">{items}</nav>
        <Link href="/sign-in" className="btn btn-quiet hidden whitespace-nowrap sm:inline-flex">{t("sign-in")}</Link>
        <Link href="/join" className="btn btn-primary whitespace-nowrap max-sm:px-3 max-[23rem]:hidden"><span className="sm:hidden">{t("join-short")}</span><span className="max-sm:hidden">{t("join")}</span></Link>
        <button type="button" className="btn btn-quiet px-2 xl:hidden" onClick={() => menu.current?.showModal()}>
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
          <span className="sr-only">{t("menu")}</span>
        </button>
      </div>
      <dialog ref={menu} aria-label={t("menu")} onClick={(e) => e.target === menu.current && menu.current.close()}
        className="midnight m-0 ml-auto h-dvh max-h-none w-[min(20rem,86vw)] border-l p-5 backdrop:bg-black/60">
        <button type="button" className="btn btn-quiet mb-3 ml-auto flex" onClick={() => menu.current?.close()}>{t("close")}</button>
        <nav aria-label={t("menu")} className="grid gap-1 text-lg">
          {items}
          <Link href="/join" className="btn btn-primary mt-4">{t("join")}</Link>
          <Link href="/sign-in" className="btn mt-2">{t("sign-in")}</Link>
        </nav>
      </dialog>
    </header>
  );
}
