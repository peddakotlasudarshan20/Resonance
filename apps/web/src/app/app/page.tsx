"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { Invitations, ProfileSteps, YourProjects } from "@/components/dashboards";
import { CircleNudge } from "@/components/circles";
import { Matches } from "@/components/matches";
import { Feed } from "@/components/network/feed";
import { useRequests, useWorkspaces } from "@/lib/collab";
import { useCommunities } from "@/lib/network";
import { useMe } from "@/lib/session";

/** What is new on the left, what is yours on the right. On a phone, what waits for an answer comes first. */
export default function Home() {
  const t = useTranslations("dashboard");
  const me = useMe();
  const requests = useRequests().data, spaces = useWorkspaces().data;
  const joined = useCommunities().data?.filter((c) => c.joined) ?? [];
  // Blank until known, because a zero would be a claim.
  const counts = [["count-requests", requests?.filter((r) => r.incoming && r.status === "PENDING").length], ["count-unread", spaces?.reduce((n, w) => n + (w.unread ?? 0), 0)], ["count-spaces", spaces?.length]] as const;
  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <h1 className="title">{t("hello", { name: me.profile!.displayName.split(" ")[0]! })}</h1>
        <ul className="flex flex-wrap gap-x-6 gap-y-1">{counts.map(([k, n]) => <li key={k}><Link href="/app/messages" className="flex min-h-11 items-baseline gap-1.5 pt-1.5 hover:underline"><span className={`text-[1.25rem] font-semibold tabular-nums ${n && k !== "count-spaces" ? "text-need" : ""}`}>{n ?? "\u00a0"}</span> <span className="text-muted">{t(k)}</span></Link></li>)}</ul>
      </div>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
        <div className="grid content-start gap-6"><Invitations me={me} /><CircleNudge /><div className="xl:hidden"><ProfileSteps me={me} /></div><Feed /></div>
        <aside className="grid content-start gap-6">
          <div className="max-xl:hidden"><ProfileSteps me={me} /></div>
          <section><div className="mb-3 flex items-center justify-between gap-3"><h2 className="heading">{t("who-can-help")}</h2><Link href="/app/people" className="link inline-flex min-h-11 items-center">{t("find-people")}</Link></div><Matches me={me} most={3} narrow /></section>
          <YourProjects />
          {joined.length > 0 && <section className="panel"><h2 className="heading">{t("your-communities")}</h2><ul className="mt-2">{joined.slice(0, 6).map((c) => <li key={c.id}><Link href={`/app/communities/${c.slug}`} className="link inline-flex min-h-11 items-center">{c.name}</Link></li>)}</ul></section>}
        </aside>
      </div>
    </>
  );
}
