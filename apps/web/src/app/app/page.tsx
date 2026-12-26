"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { Dashboard, Invitations, type DashboardKind } from "@/components/dashboards";
import { useMe } from "@/lib/session";

/** Someone with several roles gets a tab for each kind of dashboard; the main role opens first. */
export default function Home() {
  const t = useTranslations("dashboard");
  const me = useMe();
  const kinds = [...new Set(me.profile!.identities.map((i) => i.dashboard as DashboardKind))];
  if (!kinds.length) kinds.push("INDIVIDUAL");
  const [chosen, setChosen] = useState<DashboardKind | null>(null);
  const kind = chosen && kinds.includes(chosen) ? chosen : kinds[0]!;
  return (
    <>
      <h1 className="title">{t("hello", { name: me.profile!.displayName.split(" ")[0]! })}</h1>
      <p className="mt-1 mb-6 text-muted">{t(`about-${kind}`)}</p>
      {kinds.length > 1 && (
        <fieldset className="mb-7"><legend className="sr-only">{t("choose")}</legend><div className="flex flex-wrap gap-2">
          {kinds.map((k) => <label key={k} className="chip"><input type="radio" name="dashboard" className="sr-only" checked={k === kind} onChange={() => setChosen(k)} />{t(`tab-${k}`)}</label>)}
        </div></fieldset>
      )}
      <div className="grid gap-9"><Invitations me={me} /><Dashboard me={me} kind={kind} /></div>
    </>
  );
}
