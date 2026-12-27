"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { Dashboard, Invitations, type DashboardKind } from "@/components/dashboards";
import { PlateStage } from "@/components/three/plate";
import { useRequests, useWorkspaces } from "@/lib/collab";
import { modeOf } from "@/lib/fields";
import { useMe } from "@/lib/session";

/** Someone with several roles gets a tab for each kind of dashboard; the main role opens first. */
export default function Home() {
  const t = useTranslations("dashboard");
  const me = useMe();
  const kinds = [...new Set(me.profile!.identities.map((i) => i.dashboard as DashboardKind))];
  if (!kinds.length) kinds.push("INDIVIDUAL");
  const [chosen, setChosen] = useState<DashboardKind | null>(null);
  const kind = chosen && kinds.includes(chosen) ? chosen : kinds[0]!;
  const { fields } = me.profile!;
  const requests = useRequests().data, spaces = useWorkspaces().data;
  // Your own figure: the first two fields you chose, sounding together.
  const modes = useMemo(() => (fields.length ? fields.slice(0, 2).map((f) => ({ n: f.modeN!, m: f.modeM! })) : [modeOf("physics")]), [fields]);
  // What is going on, not what you typed into your profile. Blank until known, because a zero would be a claim.
  const counts = [["count-requests", requests?.filter((r) => r.incoming && r.status === "PENDING").length], ["count-unread", spaces?.reduce((n, w) => n + (w.unread ?? 0), 0)], ["count-spaces", spaces?.length]] as const;
  return (
    <>
      <section className="midnight aurora mb-8 overflow-hidden rounded-lg border">
        <div className="relative grid items-center gap-x-6 p-6 sm:grid-cols-[1fr_15rem] sm:p-8 lg:grid-cols-[1fr_19rem]">
          <div>
            <h1 className="title">{t("hello", { name: me.profile!.displayName.split(" ")[0]! })}</h1>
            <p className="mt-1 text-muted">{t(`about-${kind}`)}</p>
            <dl className="mt-6 grid grid-cols-3 gap-2 sm:flex sm:gap-3">
              {counts.map(([k, n]) => <div key={k} className={`glass flex flex-col-reverse justify-end rounded-md px-2.5 py-2.5 sm:min-w-28 sm:px-4 ${n && k !== "count-spaces" ? "border-primary" : ""}`}><dt className="text-[.82rem] text-muted sm:text-[.9rem]">{t(k)}</dt><dd className="text-[1.45rem] leading-tight font-semibold tabular-nums">{n ?? "\u00a0"}</dd></div>)}
            </dl>
            <div className="mt-6 flex flex-wrap gap-3"><Link href="/app/projects/new" className="btn btn-primary">{t("start-project")}</Link><Link href="/app/messages" className="btn">{t("open-messages")}</Link></div>
          </div>
          <PlateStage modes={modes} className="mx-auto aspect-square w-full max-w-60 sm:-my-6 lg:max-w-none" />
        </div>
      </section>
      {kinds.length > 1 && (
        <fieldset className="mb-7"><legend className="sr-only">{t("choose")}</legend><div className="flex flex-wrap gap-2">
          {kinds.map((k) => <label key={k} className="chip"><input type="radio" name="dashboard" className="sr-only" checked={k === kind} onChange={() => setChosen(k)} />{t(`tab-${k}`)}</label>)}
        </div></fieldset>
      )}
      <div className="grid gap-9"><Invitations me={me} /><Dashboard me={me} kind={kind} /></div>
    </>
  );
}
