"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { When } from "@/components/network/when";
import { Empty, Loading, Problem } from "@/components/ui";
import { call } from "@/lib/api/client";
import type { Notice } from "@/lib/api/network";
import { useNotices, useRefresh } from "@/lib/network";

export default function NoticesPage() {
  const t = useTranslations("network");
  const list = useNotices();
  const refresh = useRefresh();
  // What was new when the page opened stays marked while it is being read.
  const [fresh, setFresh] = useState<string[]>([]);
  const unread = list.data?.unread ?? 0;
  useEffect(() => {
    if (!unread) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFresh((f) => [...f, ...list.data!.items.filter((n) => !n.read).map((n) => n.id)]);
    void call("POST", "/notices/read").then(() => refresh("notices"), () => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unread]);
  if (list.error) return <Problem error={list.error} retry={() => void list.refetch()} />;
  if (!list.data) return <Loading />;
  const say = (n: Notice) => t.rich(`notice-${n.kind as "REQUEST"}`, { name: n.actorName ?? t("someone"), subject: n.subject, b: (c) => <strong>{c}</strong> });
  return (
    <>
      <h1 className="title mb-5">{t("notices")}</h1>
      {!list.data.items.length ? <Empty title={t("no-notices")}>{t("no-notices-text")}</Empty> : (
        <ul className="panel divide-y p-0">{list.data.items.map((n) => (
          <li key={n.id}><Link href={n.path} className={`flex items-baseline justify-between gap-4 px-5 py-4 wrap-anywhere hover:bg-raised ${fresh.includes(n.id) ? "shadow-[inset_4px_0_0_var(--need)]" : ""}`}><span>{say(n)}</span><span className="shrink-0 text-[.92rem] text-muted"><When at={n.createdAt} /></span></Link></li>
        ))}</ul>
      )}
    </>
  );
}
