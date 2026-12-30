"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { Figure } from "../figure";
import { call } from "@/lib/api/client";
import type { Community } from "@/lib/api/network";
import { fieldColour, FIELDS } from "@/lib/fields";
import { useCommunities, useRefresh } from "@/lib/network";
import { Loading, Problem, useAction } from "../ui";

export function JoinButton({ community: c, className = "" }: { community: Community; className?: string }) {
  const t = useTranslations("network");
  const refresh = useRefresh();
  const { busy, run } = useAction();
  return <button type="button" aria-pressed={c.joined} disabled={busy} className={`btn ${c.joined ? "" : "btn-primary"} ${className}`} onClick={() => run(async () => { await call(c.joined ? "DELETE" : "PUT", `/communities/${c.id}/membership`); await refresh("communities", "feed"); })}>{c.joined ? t("joined") : t("join-community")}<span className="sr-only"> {c.name}</span></button>;
}

export function CommunityFigure({ community: c, className = "h-14 w-14" }: { community: Community; className?: string }) {
  const mode = FIELDS.find((f) => f.slug === c.fieldSlug)?.mode ?? { n: 1, m: 2 };
  return <span className={`shrink-0 ${className}`} style={{ color: fieldColour(c.fieldSlug ?? "other") }}><Figure modes={[mode]} className="h-full w-full" stroke={2.6} /></span>;
}

export function CommunityList({ member }: { member: boolean }) {
  const t = useTranslations("network");
  const list = useCommunities();
  if (list.error) return <Problem error={list.error} retry={() => void list.refetch()} />;
  if (!list.data) return <Loading />;
  return (
    <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {list.data.map((c) => (
        <li key={c.id} className="panel flex gap-4">
          <CommunityFigure community={c} />
          <div className="min-w-0 grow">
            <h2 className="heading"><Link href={member ? `/app/communities/${c.slug}` : `/join?next=${encodeURIComponent(`/app/communities/${c.slug}`)}`} className="hover:underline">{c.name}</Link></h2>
            <p className="text-muted">{c.description}</p>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3"><span className="text-[.95rem] text-muted">{t("community-size", { members: c.members, posts: c.posts })}</span>{member && <JoinButton community={c} />}</div>
          </div>
        </li>
      ))}
    </ul>
  );
}
