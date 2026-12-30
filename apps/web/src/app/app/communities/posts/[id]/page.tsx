"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Vote } from "@/components/network/post";
import { When } from "@/components/network/when";
import { ReportDialog } from "@/components/report-dialog";
import { AskReason, Loading, Modal, Problem, TextArea, useAction } from "@/components/ui";
import { call } from "@/lib/api/client";
import { usePost, useRefresh } from "@/lib/network";
import { useMe } from "@/lib/session";

export default function PostPage() {
  const t = useTranslations("network");
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const me = useMe();
  const view = usePost(id);
  const refresh = useRefresh();
  const [text, setText] = useState("");
  const [open, setOpen] = useState<"report" | "delete" | "remove" | null>(null);
  const { busy, error, run } = useAction();
  if (view.error) return <Problem error={view.error} />;
  if (!view.data) return <Loading />;
  const { post: p, comments } = view.data;
  const again = () => refresh("post", "posts", "feed");
  const home = `/app/communities/${p.communitySlug}`;
  return (
    <div className="mx-auto max-w-[46rem] wrap-anywhere">
      <p className="mb-3"><Link href={home} className="link inline-flex min-h-11 items-center">{p.communityName}</Link></p>
      <article className="panel">
        <p className="flex flex-wrap items-center gap-x-2 text-[.95rem] text-muted"><span className={`tag ${p.kind === "QUESTION" ? "tag-need" : "tag-can"}`}>{t(`post-${p.kind}`)}</span><Link href={`/app/people/${p.authorId}`} className="hover:underline">{p.authorName}</Link><When at={p.createdAt} /></p>
        <h1 className="title mt-2">{p.title}</h1>
        {p.body && <p className="mt-3 whitespace-pre-line">{p.body}</p>}
        {p.link && <a href={p.link} target="_blank" rel="noopener noreferrer nofollow" className="link mt-3 inline-flex min-h-11 items-center break-all">{p.link}</a>}
        <div className="-mb-2 -ml-2.5 mt-3 flex flex-wrap items-center gap-1">
          <Vote path={`/posts/${p.id}`} votes={p.votes} voted={p.voted} mine={p.mine} onDone={again} />
          {p.mine ? <button type="button" className="btn btn-quiet ml-auto" onClick={() => setOpen("delete")}>{t("delete")}</button> : <button type="button" className="btn btn-quiet ml-auto" onClick={() => setOpen("report")}>{t("report")}</button>}
          {!p.mine && me.staffPermissions.includes("REPORTS_REVIEW") && <button type="button" className="btn btn-quiet text-danger" onClick={() => setOpen("remove")}>{t("take-down")}</button>}
        </div>
      </article>
      <h2 className="heading mt-8 mb-3">{t("comments", { count: comments.length })}</h2>
      <ul className="grid gap-3">
        {comments.map((c) => (
          <li key={c.id} className="panel py-3">
            <p className="flex flex-wrap gap-x-2 text-[.95rem] text-muted"><Link href={`/app/people/${c.authorId}`} className="font-semibold text-ink hover:underline">{c.authorName}</Link>{c.authorId === p.authorId && <span>{t("asker")}</span>}<When at={c.createdAt} /></p>
            <p className="mt-1 whitespace-pre-line">{c.body}</p>
            <div className="-mb-1.5 -ml-2.5 flex items-center"><Vote path={`/comments/${c.id}`} votes={c.votes} voted={c.voted} mine={c.mine} onDone={again} />{c.mine && <button type="button" className="inline-flex min-h-11 cursor-pointer items-center px-2.5 text-muted hover:text-ink" disabled={busy} onClick={() => run(async () => { await call("DELETE", `/comments/${c.id}`); await again(); })}>{t("delete")}</button>}</div>
          </li>
        ))}
      </ul>
      <form className="panel mt-4 grid gap-3" onSubmit={(e) => { e.preventDefault(); void run(async () => { await call("POST", `/posts/${p.id}/comments`, { body: text }); setText(""); await again(); }); }}>
        <TextArea label={t("your-comment")} required maxLength={4000} value={text} onChange={(e) => setText(e.target.value)} />
        <Problem error={open ? null : error} />
        <button className="btn btn-primary justify-self-start" disabled={busy || !text.trim()}>{t("comment")}</button>
      </form>
      <ReportDialog open={open === "report"} onClose={() => setOpen(null)} name={p.authorName} subject={{ userId: p.authorId }} about={`${t("post-label")} "${p.title}" (${p.id})`} />
      <Modal open={open === "delete"} onClose={() => setOpen(null)} title={t("delete-post")}><p>{t("delete-post-text")}</p><Problem error={error} /><button type="button" className="btn btn-danger mt-5" disabled={busy} onClick={() => run(async () => { await call("DELETE", `/posts/${p.id}`); await refresh("posts", "feed", "communities"); router.push(home); })}>{t("delete")}</button></Modal>
      <AskReason open={open === "remove"} onClose={() => setOpen(null)} danger title={t("take-down")} label={t("take-down-why")} action={t("take-down")} onSubmit={async (reason) => { await call("POST", `/staff/posts/${p.id}/remove`, { reason }); await refresh("posts", "feed"); router.push(home); }} />
    </div>
  );
}
