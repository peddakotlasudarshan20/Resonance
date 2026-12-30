"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { call } from "@/lib/api/client";
import type { FeedItem } from "@/lib/api/network";
import { useFeed } from "@/lib/network";
import { Empty, Loading, Problem, useAction } from "../ui";
import { Composer } from "./post";
import { When } from "./when";

function Item({ item: i }: { item: FeedItem }) {
  const t = useTranslations("network");
  const label = i.type === "POST" ? t(`post-${i.kind as "QUESTION"}`) : i.type === "OPPORTUNITY" ? t(`opp-${i.kind as "JOB"}`) : i.type === "PAPER" ? t(`paper-${i.kind as "PAPER"}`) : i.kind;
  return (
    <article className="panel wrap-anywhere">
      <p className="flex flex-wrap items-center gap-x-2 text-[.95rem] text-muted">
        <span className={`tag ${i.type === "POST" && i.kind === "QUESTION" ? "tag-need" : "tag-can"}`}>{label}</span>
        {i.byName && <span>{i.byName}</span>}
        {i.bySource && (i.sourcePath ? <Link href={i.sourcePath} className="hover:underline">{i.bySource}</Link> : <span>{i.bySource}</span>)}
        <When at={i.createdAt} />
      </p>
      <h3 className="mt-2 text-[1.2rem]"><Link href={i.path} className="hover:underline">{i.title}</Link></h3>
      {i.body && <p className="mt-1.5 line-clamp-4 whitespace-pre-line">{i.body}</p>}
      <p className="mt-2 flex flex-wrap gap-x-5"><Link href={i.path} className="link inline-flex min-h-11 items-center">{t(`open-${i.type}`)}</Link>{i.link && <a href={i.link} target="_blank" rel="noopener noreferrer nofollow" className="link inline-flex min-h-11 items-center">{i.type === "PROJECT" ? t("evidence") : t("details-link")}</a>}</p>
    </article>
  );
}

export function Feed() {
  const t = useTranslations("network");
  const first = useFeed();
  const [older, setOlder] = useState<FeedItem[]>([]);
  const [end, setEnd] = useState(false);
  const { busy, error, run } = useAction();
  // Something can arrive in both lists while the first is refreshed.
  const all = [...new Map([...(first.data ?? []), ...older].map((i) => [i.type + i.id, i])).values()];
  return (
    <section aria-label={t("feed")} className="grid content-start gap-4">
      <Composer />
      {first.error ? <Problem error={first.error} retry={() => void first.refetch()} /> : !first.data ? <Loading /> : !all.length ? <Empty title={t("feed-empty")}>{t("feed-empty-text")}</Empty> : <>
        {all.map((i) => <Item key={i.type + i.id} item={i} />)}
        <Problem error={error} />
        {!end && first.data.length >= 30 && <button type="button" className="btn" disabled={busy} onClick={() => run(async () => { const more = await call<FeedItem[]>("GET", `/feed?before=${encodeURIComponent(all.at(-1)!.createdAt)}`); setOlder((o) => [...o, ...more]); if (more.length < 30) setEnd(true); })}>{t("older")}</button>}
      </>}
    </section>
  );
}
