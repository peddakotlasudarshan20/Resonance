"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { Invitations } from "@/components/dashboards";
import { Empty } from "@/components/ui";
import { useMe } from "@/lib/session";

export default function Organisations() {
  const t = useTranslations("orgs");
  const d = useTranslations("dashboard");
  const me = useMe();
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="title">{t("mine")}</h1><Link href="/app/organisations/new" className="btn btn-primary">{t("create")}</Link></div>
      <p className="prose-width text-muted">{t("mine-text")}</p>
      <Invitations me={me} />
      {me.organisations.length === 0 ? <Empty title={t("none-mine")}>{t("none-mine-text")}</Empty> : (
        <ul className="grid gap-4 md:grid-cols-2">{me.organisations.map((o) => (
          <li key={o.id} className="panel"><h2 className="heading"><Link href={`/app/organisations/${o.slug}`} className="hover:underline">{o.name}</Link></h2><p className="text-muted">{o.typeName}. {d("you-are", { role: d(`role-${o.role}`) })}</p></li>
        ))}</ul>
      )}
    </div>
  );
}
