"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, type ReactNode } from "react";
import { api, unwrap } from "@/lib/api/client";
import { useMe } from "@/lib/session";
import { Gate } from "../gate";
import { LogoMark } from "../logo";
import { StaffGate } from "./session";
import { Loading, Problem } from "../ui";

const TABS = [
  ["figures", "/staff", "FIGURES_VIEW"], ["reports", "/staff/reports", "REPORTS_REVIEW"], ["appeals", "/staff/appeals", "APPEALS_DECIDE"],
  ["verification", "/staff/verification", "VERIFICATION_DECIDE"], ["terms", "/staff/terms", "TERMS_REVIEW"], ["accounts", "/staff/accounts", "ACCOUNTS_VIEW"],
  ["people", "/staff/people", "STAFF_MANAGE"], ["audit", "/staff/audit", "AUDIT_VIEW"],
] as const;

function Tabs() {
  const t = useTranslations("staff");
  const me = useMe();
  const path = usePathname();
  const queues = useQuery({ queryKey: ["staff", "queues"], refetchInterval: 15_000, queryFn: () => unwrap(api.GET("/api/v1/staff/queues")) });
  const count = (k: string) => queues.data?.[k as keyof typeof queues.data] ?? 0;
  return (
    <nav aria-label={t("area")} className="mb-8 border-b">
      <ul className="flex gap-1 overflow-x-auto pb-px">
        {TABS.filter(([, , p]) => me.staffPermissions.includes(p)).map(([k, href]) => (
          <li key={k}><Link href={href} aria-current={path === href ? "page" : undefined} className="flex min-h-12 items-center gap-2 px-3 whitespace-nowrap text-muted hover:text-ink aria-[current=page]:text-ink aria-[current=page]:shadow-[inset_0_-3px_0_var(--brass)]">{t(k)}{count(k) > 0 && <span className="tag tag-need">{count(k)}</span>}</Link></li>
        ))}
      </ul>
    </nav>
  );
}

function NotYours() {
  const t = useTranslations("staff");
  const me = useMe();
  const router = useRouter();
  const landing = usePathname() === "/staff";
  const first = TABS.find(([, , p]) => me.staffPermissions.includes(p));
  useEffect(() => { if (landing && first) router.replace(first[1]); }, [landing, first, router]);
  return landing && first ? <Loading /> : <p>{t("choose-tab")} {first && <Link className="link" href={first[1]}>{t(first[0])}</Link>}</p>;
}

function Allowed({ children }: { children: ReactNode }) {
  const t = useTranslations("staff");
  const me = useMe();
  const path = usePathname();
  if (!me.staffRoles.length) return <Problem error={{ message: t("not-staff") }} />;
  const tab = TABS.find(([, href]) => href === path);
  return <StaffGate><Tabs />{tab && !me.staffPermissions.includes(tab[2]) ? <NotYours /> : children}</StaffGate>;
}

export function StaffShell({ children }: { children: ReactNode }) {
  const t = useTranslations("staff");
  return (
    <div className="desk min-h-dvh">
      <header className="border-b bg-surface"><div className="wrap flex min-h-16 items-center gap-3"><LogoMark className="h-9 w-9 text-primary" /><p className="grow font-semibold">{t("area")}</p><Link href="/app" className="btn">{t("leave")}</Link></div></header>
      <main id="main" className="wrap py-8"><Gate><Allowed>{children}</Allowed></Gate></main>
    </div>
  );
}
