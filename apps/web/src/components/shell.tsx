"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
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
  settings: "M4 7h9M17 7h3M4 17h3M11 17h9M15 9.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM9 19.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z",
} as const;
const NAV = [["home", "/app"], ["people", "/app/people"], ["projects", "/app/projects"], ["messages", "/app/messages"], ["organisations", "/app/organisations"], ["publications", "/app/publications"], ["profile", "/app/profile"], ["settings", "/app/settings"]] as const;
/** Five fit on a phone; the other three sit at the top of the screen. */
const TOP = ["organisations", "publications", "settings"] as const;
const BAR = NAV.filter(([k]) => !(TOP as readonly string[]).includes(k));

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
  const badge = (k: string) => k === "messages" && waiting > 0 && <span className="rounded-full bg-brass px-2 text-[.85rem] font-semibold text-[#06281d]">{waiting}<span className="sr-only"> {t("waiting")}</span></span>;
  const active = (href: string) => (href === "/app" ? path === href : path.startsWith(href));
  return (
    <div className="lg:grid lg:min-h-dvh lg:grid-cols-[17rem_1fr]">
      <a href="#main" className="btn skip">{t("skip")}</a>
      <aside className="midnight aurora sticky top-3 m-3 mr-0 hidden h-[calc(100dvh-1.5rem)] flex-col gap-6 overflow-y-auto rounded-lg p-5 lg:flex">
        <Link href="/app" className="flex min-h-11 items-center"><Logo /></Link>
        <Switcher />
        <nav aria-label={t("main")}>
          <ul className="grid gap-1">
            {NAV.map(([k, href]) => (
              <li key={k}><Link href={href} aria-current={active(href) ? "page" : undefined} className="flex min-h-11 items-center gap-3 rounded-full px-4 text-muted transition-[transform,background-color] duration-200 hover:translate-x-1 hover:bg-raised hover:text-ink aria-[current=page]:bg-primary aria-[current=page]:font-semibold aria-[current=page]:text-on-primary"><Icon name={k} />{t(k)}{badge(k)}</Link></li>
            ))}
          </ul>
        </nav>
        <div className="mt-auto grid gap-1">
          {!!me?.staffRoles.length && <Link href="/staff" className="btn">{t("staff")}</Link>}
          <InstallApp />
          <Link href="/help" className="flex min-h-11 items-center px-3 text-muted hover:text-ink">{t("help")}</Link>
          <button type="button" className="flex min-h-11 cursor-pointer items-center px-3 text-start text-muted hover:text-ink" onClick={() => void leave()}>{t("sign-out")}</button>
        </div>
      </aside>
      <div className="min-w-0">
        <header className="midnight flex min-h-16 items-center gap-3 px-4 py-2 lg:hidden">
          <Link href="/app" aria-label={t("home")} className="grid h-11 w-11 shrink-0 place-items-center"><LogoMark className="h-9 w-9" /></Link>
          <Switcher />
          {!!me?.staffRoles.length && <Link href="/staff" className="btn ml-auto shrink-0">{t("staff-short")}</Link>}
          <nav aria-label={t("more")} className={`flex shrink-0 ${me?.staffRoles.length ? "" : "ml-auto"}`}>
            {TOP.map((k) => <Link key={k} href={`/app/${k}`} aria-label={t(k)} aria-current={active(`/app/${k}`) ? "page" : undefined} className="grid h-11 w-11 place-items-center text-muted aria-[current=page]:text-ink"><Icon name={k} /></Link>)}
          </nav>
        </header>
        <main id="main" tabIndex={-1} className="mx-auto max-w-[70rem] px-4 pt-7 pb-28 outline-none sm:px-8 lg:py-10"><Gate>{children}</Gate></main>
      </div>
      <nav aria-label={t("main")} className="midnight glass-bar fixed inset-x-0 bottom-0 z-30 border-t pb-[env(safe-area-inset-bottom)] lg:hidden">
        <ul className="grid grid-cols-5">
          {BAR.map(([k, href]) => (
            <li key={k} className="min-w-0"><Link href={href} aria-current={active(href) ? "page" : undefined} className="flex min-h-16 flex-col items-center justify-center gap-0.5 text-[.78rem] text-muted aria-[current=page]:text-ink aria-[current=page]:shadow-[inset_0_3px_0_var(--brass)]"><span className="flex items-center gap-1"><Icon name={k} />{badge(k)}</span><span className="max-w-full truncate px-0.5">{t(`${k}-short`)}</span></Link></li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
