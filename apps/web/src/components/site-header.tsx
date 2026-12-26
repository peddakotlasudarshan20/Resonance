"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useRef } from "react";
import { Logo } from "./logo";

const LINKS = ["/how-it-works", "/fields", "/explore/researchers", "/explore/projects", "/communities", "/companies", "/universities", "/opportunities"] as const;

export function SiteHeader() {
  const t = useTranslations("nav");
  const path = usePathname();
  const menu = useRef<HTMLDialogElement>(null);
  const items = LINKS.map((href) => (
    <Link key={href} href={href} aria-current={path === href ? "page" : undefined} onClick={() => menu.current?.close()}
      className="flex min-h-11 items-center rounded-full px-3 whitespace-nowrap text-[.95rem] font-medium min-[1340px]:px-1.5 min-[1500px]:px-2.5 text-muted hover:bg-raised hover:text-ink aria-[current=page]:bg-raised aria-[current=page]:text-ink">
      {t(href.slice(1).replace("/", "-"))}
    </Link>
  ));
  return (
    <header className="pointer-events-none sticky top-0 z-40 -mb-[84px] px-3 pt-3 sm:px-5">
      <div aria-hidden="true" className="read-bar" />
      <a href="#main" className="btn skip pointer-events-auto">{t("skip")}</a>
      <div className="midnight float-bar pointer-events-auto mx-auto flex min-h-[60px] max-w-[82.5rem] items-center gap-2 pr-2.5 pl-5 sm:gap-3 sm:pl-7">
        <Link href="/" className="mr-auto shrink-0 flex min-h-11 items-center min-[1340px]:mr-3"><Logo /></Link>
        <nav aria-label={t("main")} className="mr-auto hidden min-[1340px]:flex">{items}</nav>
        <Link href="/sign-in" className="btn btn-quiet hidden px-3 whitespace-nowrap sm:inline-flex">{t("sign-in")}</Link>
        <Link href="/join" className="btn btn-primary whitespace-nowrap max-sm:px-3 max-[23rem]:hidden"><span className="sm:hidden">{t("join-short")}</span><span className="max-sm:hidden">{t("join")}</span></Link>
        <button type="button" className="btn btn-quiet px-2 min-[1340px]:hidden" onClick={() => menu.current?.showModal()}>
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
          <span className="sr-only">{t("menu")}</span>
        </button>
      </div>
      <dialog ref={menu} aria-label={t("menu")} onClick={(e) => e.target === menu.current && menu.current.close()}
        className="midnight pointer-events-auto m-0 ml-auto h-dvh max-h-none w-[min(20rem,86vw)] border-l p-5 backdrop:bg-black/60">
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
