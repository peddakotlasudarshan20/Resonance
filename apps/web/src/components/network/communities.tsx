"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { Figure } from "../figure";
import catalogue from "@/content/en/topics.json";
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

const KNOWN: Community[] = [
  ["ideas-for-beginners", "First Ideas", "A place to ask anything and show a first idea. No question is too simple.", undefined],
  ["ai-machine-learning", "AI and Machine Learning", "Models, data and what they can honestly claim.", "computer-science"],
  ["web-cloud-devops", "Web, Cloud and DevOps", "Building and running software: web development, AWS, containers and automation.", "computer-science"],
  ...catalogue.fields.filter((f) => f.slug !== "other").map((f) => [f.slug, f.name, `Questions, papers and progress in ${f.name.toLowerCase()}.`, f.slug] as const),
].map(([slug, name, description, fieldSlug]) => ({ id: slug!, slug: slug!, name: name!, description: description!, fieldSlug, members: 0, posts: 0, joined: false }));

export function CommunityList({ member }: { member: boolean }) {
  const t = useTranslations("network");
  const list = useCommunities();
  // Visitors see what exists even while the server is still starting; members need the live list.
  if (list.error && member) return <Problem error={list.error} retry={() => void list.refetch()} />;
  if (!list.data && member) return <Loading />;
  const shown = list.data ?? KNOWN;
  return (
    <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {shown.map((c) => (
        <li key={c.id} className="panel flex gap-4">
          <CommunityFigure community={c} />
          <div className="min-w-0 grow">
            <h2 className="heading"><Link href={member ? `/app/communities/${c.slug}` : `/join?next=${encodeURIComponent(`/app/communities/${c.slug}`)}`} className="hover:underline">{c.name}</Link></h2>
            <p className="text-muted">{c.description}</p>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3"><span className="text-[.95rem] text-muted">{list.data ? t("community-size", { members: c.members, posts: c.posts }) : ""}</span>{member && <JoinButton community={c} />}</div>
          </div>
        </li>
      ))}
    </ul>
  );
}
