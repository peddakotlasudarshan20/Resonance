"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { CommunityFigure, JoinButton } from "@/components/network/communities";
import { Composer, POST_KINDS, PostCard } from "@/components/network/post";
import { Empty, Loading, Pager, Problem, SelectField, TextField } from "@/components/ui";
import { useCommunities, usePosts } from "@/lib/network";

export default function CommunityPage() {
  const t = useTranslations("network");
  const { slug } = useParams<{ slug: string }>();
  const all = useCommunities();
  const c = all.data?.find((x) => x.slug === slug);
  const [typed, setTyped] = useState("");
  const [f, setF] = useState({ q: "", kind: "", top: false, page: 0 });
  useEffect(() => { const timer = setTimeout(() => setF((x) => (x.q === typed ? x : { ...x, q: typed, page: 0 })), 300); return () => clearTimeout(timer); }, [typed]);
  const posts = usePosts({ community: slug, ...f });
  if (all.error) return <Problem error={all.error} />;
  if (!all.data) return <Loading />;
  if (!c) return <Problem error={{ message: t("no-community") }} />;
  return (
    <>
      <header className="panel mb-5 flex flex-wrap items-center gap-5">
        <CommunityFigure community={c} className="h-20 w-20" />
        <div className="min-w-0 grow basis-60"><p><Link href="/app/communities" className="link">{t("communities")}</Link></p><h1 className="title">{c.name}</h1><p className="text-muted">{c.description} {t("community-size", { members: c.members, posts: c.posts })}</p></div>
        <JoinButton community={c} />
      </header>
      <Composer community={c} />
      <form role="search" className="my-5 grid gap-4 sm:grid-cols-3" onSubmit={(e) => e.preventDefault()}>
        <TextField label={t("search-posts")} type="search" maxLength={100} value={typed} onChange={(e) => setTyped(e.target.value)} />
        <SelectField label={t("kind")} value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value, page: 0 })} options={[["", t("any-kind")], ...POST_KINDS.map((k) => [k, t(`post-${k}`)] as const)]} />
        <SelectField label={t("order")} value={f.top ? "top" : "new"} onChange={(e) => setF({ ...f, top: e.target.value === "top", page: 0 })} options={[["new", t("newest")], ["top", t("most-useful")]]} />
      </form>
      {posts.error ? <Problem error={posts.error} retry={() => void posts.refetch()} /> : !posts.data ? <Loading /> : !posts.data.items.length ? <Empty title={f.q || f.kind ? t("no-match") : t("no-posts")}>{!f.q && !f.kind && t("no-posts-text")}</Empty>
        : <><div className="grid gap-4">{posts.data.items.map((p) => <PostCard key={p.id} post={p} inside />)}</div><Pager page={f.page} hasMore={posts.data.hasMore} onPage={(page) => setF({ ...f, page })} /></>}
    </>
  );
}
