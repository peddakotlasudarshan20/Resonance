"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Loading, Modal, Problem, useAction } from "@/components/ui";
import { api, unwrap } from "@/lib/api/client";
import { useMe } from "@/lib/session";

export default function Workspace() {
  const t = useTranslations("collab");
  const format = useFormatter();
  const router = useRouter();
  const queries = useQueryClient();
  const { id } = useParams<{ id: string }>();
  const myId = useMe().profile!.id;
  const [text, setText] = useState("");
  const [leaving, setLeaving] = useState(false);
  const { busy, error, run } = useAction();
  const end = useRef<HTMLDivElement>(null);
  const path = { params: { path: { id } } };
  // Asked again every 2.5 seconds while the page is in front.
  const space = useQuery({ queryKey: ["workspace", id], refetchInterval: 2_500, queryFn: () => unwrap(api.GET("/api/v1/workspaces/{id}", path)) });
  const last = space.data?.messages.at(-1)?.id;
  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
    void queries.invalidateQueries({ queryKey: ["workspaces"] }); // Reading clears the unread count.
  }, [last, queries]);

  if (space.error) return <Problem error={space.error} />;
  if (!space.data) return <Loading />;
  const { messages, members, projectId, projectTitle } = space.data;
  const others = members.filter((m) => m.id !== myId);
  const send = () => text.trim() && !busy && void run(async () => {
    await unwrap(api.POST("/api/v1/workspaces/{id}/messages", { ...path, body: { body: text } }));
    setText("");
    await space.refetch();
  });
  return (
    <div className="flex h-[calc(100dvh-12rem)] min-h-96 flex-col gap-4 lg:h-[calc(100dvh-5rem)]">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 wrap-anywhere">
          <h1 className="heading">{projectTitle ?? (others.map((m) => m.name).join(", ") || t("nobody-left"))}</h1>
          <p className="text-muted">{t("private", { names: members.map((m) => m.name).join(", ") })}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/app/messages" className="btn">{t("all-messages")}</Link>
          {projectId && <Link href={`/app/projects/${projectId}`} className="btn">{t("open-project")}</Link>}
          <button type="button" className="btn btn-quiet" onClick={() => setLeaving(true)}>{t("leave")}</button>
        </div>
      </header>
      <div role="log" aria-label={t("messages")} tabIndex={0} className="panel min-h-0 grow overflow-y-auto">
        {!messages.length && <p className="text-muted">{t("say-hello")}</p>}
        <ul className="grid gap-3">
          {messages.map((m) => {
            const own = m.authorId === myId;
            return (
              <li key={m.id} className={`max-w-[85%] rounded-md border px-4 py-2.5 wrap-anywhere ${own ? "justify-self-end border-primary bg-raised" : "justify-self-start bg-ground"}`}>
                <p className="text-[.85rem] text-muted">{own ? t("you") : m.authorName} · {format.dateTime(new Date(m.createdAt), { dateStyle: "medium", timeStyle: "short" })}</p>
                <p className="whitespace-pre-wrap">{m.body}</p>
              </li>
            );
          })}
        </ul>
        <div ref={end} />
      </div>
      <Problem error={error} />
      <form className="flex items-end gap-3" onSubmit={(e) => { e.preventDefault(); send(); }}>
        <label className="grow"><span className="sr-only">{t("write")}</span>
          <textarea className="input min-h-[46px]!" rows={1} maxLength={4000} placeholder={t("write")} value={text} onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(); } }} />
        </label>
        <button className="btn btn-primary" disabled={busy || !text.trim()}>{t("send")}</button>
      </form>
      <Modal open={leaving} onClose={() => setLeaving(false)} title={t("leave")}>
        <p>{projectId ? t("leave-project") : t("leave-text")}</p>
        <Problem error={error} />
        <button type="button" className="btn btn-danger mt-5" disabled={busy} onClick={() => run(async () => { await unwrap(api.POST("/api/v1/workspaces/{id}/leave", path)); await queries.invalidateQueries({ queryKey: ["workspaces"] }); router.push("/app/messages"); })}>{t("leave")}</button>
      </Modal>
    </div>
  );
}
