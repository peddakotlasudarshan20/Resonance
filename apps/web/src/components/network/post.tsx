"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { call } from "@/lib/api/client";
import type { Community, PostCard as Post, PostKind } from "@/lib/api/network";
import { useCommunities, useRefresh } from "@/lib/network";
import { Modal, Problem, SelectField, TextArea, TextField, useAction } from "../ui";
import { When } from "./when";

export const POST_KINDS: PostKind[] = ["QUESTION", "DISCUSSION", "UPDATE", "PAPER"];

export function Vote({ path, votes, voted, mine, onDone }: { path: string; votes: number; voted: boolean; mine: boolean; onDone: () => Promise<unknown> }) {
  const t = useTranslations("network");
  const { busy, run } = useAction();
  return (
    <button type="button" aria-pressed={voted} disabled={busy || mine} title={mine ? t("own-vote") : undefined} onClick={() => run(async () => { await call(voted ? "DELETE" : "PUT", `${path}/vote`); await onDone(); })}
      className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md px-2.5 text-muted hover:bg-raised hover:text-ink disabled:cursor-default disabled:hover:bg-transparent aria-pressed:font-semibold aria-pressed:text-brass-text">
      <svg viewBox="0 0 16 16" className="h-4 w-4" fill={voted ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true"><path d="M8 2.500l5 6h-3v5H6v-5H3z" /></svg>
      <span className="tabular-nums">{votes}</span><span className="sr-only">{t("useful")}</span>
    </button>
  );
}

export function PostCard({ post: p, inside }: { post: Post; inside?: boolean }) {
  const t = useTranslations("network");
  const refresh = useRefresh();
  return (
    <article className="panel wrap-anywhere">
      <p className="flex flex-wrap items-center gap-x-2 text-[.95rem] text-muted">
        <span className={`tag ${p.kind === "QUESTION" ? "tag-need" : "tag-can"}`}>{t(`post-${p.kind}`)}</span>
        <Link href={`/app/people/${p.authorId}`} className="hover:underline">{p.authorName}</Link>
        {!inside && <span>{t.rich("in", { name: p.communityName, a: (c) => <Link href={`/app/communities/${p.communitySlug}`} className="hover:underline">{c}</Link> })}</span>}
        <When at={p.createdAt} />
      </p>
      <h3 className="mt-2 text-[1.2rem]"><Link href={`/app/communities/posts/${p.id}`} className="hover:underline">{p.title}</Link></h3>
      {p.body && <p className="mt-1.5 line-clamp-4 whitespace-pre-line">{p.body}</p>}
      <div className="-mb-2 -ml-2.5 mt-2 flex items-center gap-1">
        <Vote path={`/posts/${p.id}`} votes={p.votes} voted={p.voted} mine={p.mine} onDone={() => refresh("posts", "feed")} />
        <Link href={`/app/communities/posts/${p.id}`} className="inline-flex min-h-11 items-center rounded-md px-2.5 text-muted hover:bg-raised hover:text-ink">{t("comments", { count: p.comments })}</Link>
      </div>
    </article>
  );
}

/** A quiet line that opens into the whole form, as people expect at the top of a feed. */
export function Composer({ community }: { community?: Community }) {
  const t = useTranslations("network");
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="panel pressable flex w-full cursor-pointer items-center justify-between gap-3 text-start text-muted">{community ? t("ask-in", { name: community.name }) : t("ask-anywhere")}<span className="btn btn-primary pointer-events-none shrink-0 max-sm:hidden">{t("write")}</span></button>
      <Modal open={open} onClose={() => setOpen(false)} title={t("new-post")}><PostForm community={community} onDone={() => setOpen(false)} /></Modal>
    </>
  );
}

function PostForm({ community, onDone }: { community?: Community; onDone: () => void }) {
  const t = useTranslations("network");
  const list = useCommunities();
  const refresh = useRefresh();
  const [form, setForm] = useState({ communityId: community?.id ?? "", kind: "QUESTION" as PostKind, title: "", body: "", link: "" });
  const { busy, error, run } = useAction();
  const set = (part: Partial<typeof form>) => setForm((f) => ({ ...f, ...part }));
  return (
    <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); void run(async () => { await call("POST", "/posts", form); await refresh("posts", "feed", "communities"); onDone(); }); }}>
      {!community && <SelectField label={t("community")} required value={form.communityId} onChange={(e) => set({ communityId: e.target.value })} options={[["", t("choose-community")], ...(list.data ?? []).map((c) => [c.id, c.name] as const)]} />}
      <SelectField label={t("kind")} value={form.kind} onChange={(e) => set({ kind: e.target.value as PostKind })} options={POST_KINDS.map((k) => [k, t(`post-${k}`)] as const)} />
      <TextField label={t("title")} required minLength={3} maxLength={200} value={form.title} error={error?.fields.title} onChange={(e) => set({ title: e.target.value })} />
      <TextArea label={t("body")} hint={t("body-hint")} maxLength={8000} value={form.body} onChange={(e) => set({ body: e.target.value })} />
      <TextField label={t("link")} type="url" maxLength={500} value={form.link} error={error?.fields.link} onChange={(e) => set({ link: e.target.value })} />
      <Problem error={error} />
      <button className="btn btn-primary" disabled={busy}>{t("publish")}</button>
    </form>
  );
}
