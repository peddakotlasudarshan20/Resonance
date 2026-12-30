"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useRef, type ReactNode } from "react";
import { useWaiting } from "@/lib/collab";
import { useSession } from "@/lib/session";
import { Gate } from "./gate";
import { InstallApp } from "./install-app";
import { Logo, LogoMark } from "./logo";

const ICONS = {
  home: "M4 11l8-7 8 7v9h-5v-6H9v6H4z",
  people: "M8.500 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM2 20c0-4 3-6 6.500-6s6.500 2 6.500 6M16 4.500a3.500 3.500 0 0 1 0 6.200M18 14.500c2.500.8 4 2.700 4 5.500",
  projects: "M9 3h6M10 3v6L4.500 18.500A1.700 1.700 0 0 0 6 21h12a1.700 1.700 0 0 0 1.500-2.500L14 9V3M7.500 15h9",
  messages: "M4 5h16v11H9l-5 4z",
  organisations: "M4 20V5l8-2v17M12 20V9l8 2v9M2 20h20M7.500 8v.01M7.500 12v.01M7.500 16v.01M16 14v.01M16 17v.01",
  publications: "M6 2h9l5 5v15H6zM15 2v5h5M9 13h6M9 17h6M9 9h2",
  profile: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4.500 3.500-7 8-7s8 2.500 8 7",
  menu: "M4 7h16M4 12h16M4 17h16",
  settings: "M4 7h9M17 7h3M4 17h3M11 17h9M15 9.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM9 19.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z",
} as const;
const NAV = [["home", "/app"], ["people", "/app/people"], ["projects", "/app/projects"], ["messages", "/app/messages"], ["organisations", "/app/organisations"], ["publications", "/app/publications"], ["profile", "/app/profile"], ["settings", "/app/settings"]] as const;
/** The four used most sit at the bottom of a phone; everything else is one tap away in the menu. */
const BAR = NAV.slice(0, 4);
const REST = NAV.slice(4);

function Icon({ name }: { name: keyof typeof ICONS }) {
  return <svg viewBox="0 0 24 24" className="h-6 w-6 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICONS[name]} /></svg>;
}

/** Switches between your own space and the organisations you belong to. Same sign-in, different room. */
function Switcher() {
  const t = useTranslations("shell");
  const { me } = useSession();
  const router = useRouter();
  const path = usePathname();
  const current = me?.organisations.find((o) => path.startsWith(`/app/organisations/${o.slug}`))?.slug ?? "";
  if (!me?.organisations.length) return null;
  return (
    <label className="flex min-w-0 items-center gap-2">
      <span className="sr-only">{t("switch")}</span>
      <select className="input max-w-full truncate" value={current} onChange={(e) => router.push(e.target.value ? `/app/organisations/${e.target.value}` : "/app")}>
        <option value="">{t("personal", { name: me.profile?.displayName ?? "" })}</option>
        {me.organisations.map((o) => <option key={o.slug} value={o.slug}>{o.name}</option>)}
      </select>
    </label>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  const t = useTranslations("shell");
  const { me, leave } = useSession();
  const path = usePathname();
  const waiting = useWaiting();
  const menu = useRef<HTMLDialogElement>(null);
  const badge = (k: string) => k === "messages" && waiting > 0 && <span className="rounded-md bg-need px-1.5 pt-0.5 text-[.85rem] leading-tight font-semibold text-ground">{waiting}<span className="sr-only"> {t("waiting")}</span></span>;
  const active = (href: string) => (href === "/app" ? path === href : path.startsWith(href));
  const row = ([k, href]: (typeof NAV)[number]) => (
    <li key={k}><Link href={href} onClick={() => menu.current?.close()} aria-current={active(href) ? "page" : undefined} className="flex min-h-12 items-center gap-3 rounded-md px-3 hover:bg-line/50 aria-[current=page]:bg-primary aria-[current=page]:font-semibold aria-[current=page]:text-on-primary"><Icon name={k} />{t(k)}{badge(k)}</Link></li>
  );
  const last = <>
    {!!me?.staffRoles.length && <Link href="/staff" className="btn">{t("staff")}</Link>}
    <InstallApp />
    <Link href="/how-it-works" className="flex min-h-11 items-center px-3 text-muted hover:text-ink">{t("guide")}</Link>
    <Link href="/help" className="flex min-h-11 items-center px-3 text-muted hover:text-ink">{t("help")}</Link>
    <button type="button" className="flex min-h-11 cursor-pointer items-center px-3 text-start text-muted hover:text-ink" onClick={() => void leave()}>{t("sign-out")}</button>
  </>;
  return (
    <div className="lg:grid lg:min-h-dvh lg:grid-cols-[16rem_1fr]">
      <a href="#main" className="btn skip">{t("skip")}</a>
      <aside className="sticky top-0 hidden h-dvh flex-col gap-5 overflow-y-auto border-r bg-raised p-4 lg:flex">
        <Link href="/app" className="flex min-h-12 items-center px-2"><Logo /></Link>
        <Switcher />
        <nav aria-label={t("main")}><ul className="grid gap-0.5">{NAV.map(row)}</ul></nav>
        <div className="mt-auto grid">{last}</div>
      </aside>
      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex min-h-16 items-center gap-3 border-b bg-ground px-4 lg:hidden">
          <Link href="/app" aria-label={t("home")} className="mr-auto flex min-h-11 items-center max-[24rem]:hidden"><Logo /></Link>
          <Link href="/app" aria-label={t("home")} className="mr-auto grid h-11 w-11 place-items-center min-[24rem]:hidden"><LogoMark className="h-9 w-9" /></Link>
          <div className="min-w-0 max-sm:hidden"><Switcher /></div>
          {!!me?.staffRoles.length && <Link href="/staff" className="btn shrink-0">{t("staff-short")}</Link>}
        </header>
        <main id="main" tabIndex={-1} className="mx-auto max-w-[68rem] px-4 pt-6 pb-28 outline-none sm:px-8 lg:py-9"><Gate>{children}</Gate></main>
      </div>
      <nav aria-label={t("main")} className="fixed inset-x-0 bottom-0 z-30 border-t bg-ground pb-[env(safe-area-inset-bottom)] lg:hidden">
        <ul className="mx-auto grid max-w-2xl grid-cols-5">
          {BAR.map(([k, href]) => (
            <li key={k} className="min-w-0"><Link href={href} aria-current={active(href) ? "page" : undefined} className="flex min-h-16 flex-col items-center justify-center gap-0.5 text-[.84rem] text-muted aria-[current=page]:font-semibold aria-[current=page]:text-brass-text aria-[current=page]:shadow-[inset_0_3px_0_var(--primary)]"><span className="flex items-center gap-1"><Icon name={k} />{badge(k)}</span><span className="max-w-full truncate px-0.5">{t(`${k}-short`)}</span></Link></li>
          ))}
          <li className="min-w-0"><button type="button" onClick={() => menu.current?.showModal()} className={`flex min-h-16 w-full cursor-pointer flex-col items-center justify-center gap-0.5 text-[.84rem] ${REST.some(([, href]) => active(href)) ? "font-semibold text-brass-text shadow-[inset_0_3px_0_var(--primary)]" : "text-muted"}`}><Icon name="menu" />{t("menu")}</button></li>
        </ul>
      </nav>
      <dialog ref={menu} aria-label={t("menu")} onClick={(e) => e.target === menu.current && menu.current.close()}
        className="m-0 mt-auto max-h-[88dvh] w-full max-w-none rounded-t-lg border-t bg-ground p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] text-ink backdrop:bg-black/50 lg:hidden">
        <div className="mx-auto grid max-w-2xl gap-3">
          <div className="flex items-center justify-between"><p className="px-3 font-semibold">{t("menu")}</p><button type="button" className="btn btn-quiet" onClick={() => menu.current?.close()}>{t("close")}</button></div>
          <div className="sm:hidden"><Switcher /></div>
          <ul className="grid gap-0.5">{REST.map(row)}</ul>
          <div className="grid border-t pt-2">{last}</div>
        </div>
      </dialog>
    </div>
  );
}
