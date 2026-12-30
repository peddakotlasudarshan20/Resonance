"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";
import { Fragment, useEffect, useRef, useState } from "react";
import { WorkspaceTools } from "@/components/network/workspace-tools";
import { Loading, Modal, Problem, useAction } from "@/components/ui";
import { api, unwrap, type Schemas } from "@/lib/api/client";
import { mergeMessages } from "@/lib/collab";
import { useMe } from "@/lib/session";

const TABS = ["chat", "tasks", "notes", "files"] as const;

export default function Workspace() {
  const t = useTranslations("collab");
  const w = useTranslations("tools");
  const format = useFormatter();
  const router = useRouter();
  const queries = useQueryClient();
  const { id } = useParams<{ id: string }>();
  const myId = useMe().profile!.id;
  const [text, setText] = useState("");
  const [leaving, setLeaving] = useState(false);
  const [tab, setTab] = useState<(typeof TABS)[number]>("chat");
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { const from = new URLSearchParams(location.search).get("tab") as (typeof TABS)[number]; if (TABS.includes(from)) setTab(from); }, []);
  const { busy, error, run } = useAction();
  const end = useRef<HTMLDivElement>(null);
  const path = { params: { path: { id } } };
  // Asked again every 2.5 seconds while the page is in front, and after the first time only for what is new.
  const space = useQuery({ queryKey: ["workspace", id], refetchInterval: 2_500, queryFn: async () => {
    const had = queries.getQueryData<Schemas["WorkspaceDetail"]>(["workspace", id])?.messages ?? [];
    const got = await unwrap(api.GET("/api/v1/workspaces/{id}", { params: { path: { id }, query: { after: had.at(-1)?.id } } }));
    return { ...got, messages: mergeMessages(had, got.messages) };
  } });
  const last = space.data?.messages.at(-1)?.id;
  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
    void queries.invalidateQueries({ queryKey: ["workspaces"] }); // Reading clears the unread count.
  }, [last, queries]);

  if (space.error) return <Problem error={space.error} />;
  if (!space.data) return <Loading />;
  const { messages, members, projectId, projectTitle } = space.data;
  const day = (at: string) => format.dateTime(new Date(at), { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const others = members.filter((m) => m.id !== myId);
  const send = () => text.trim() && !busy && void run(async () => {
    await unwrap(api.POST("/api/v1/workspaces/{id}/messages", { ...path, body: { body: text } }));
    setText("");
    await space.refetch();
  });
  return (
    <div className={`flex flex-col gap-4 ${tab === "chat" ? "h-[calc(100dvh-13.5rem)] min-h-[30rem] lg:h-[calc(100dvh-9.5rem)]" : ""}`}>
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
      <div role="tablist" aria-label={w("tools")} className="flex gap-1 border-b">{TABS.map((k) => <button key={k} type="button" role="tab" id={`tab-${k}`} aria-selected={tab === k} aria-controls="tab-panel" onClick={() => setTab(k)} className="min-h-11 cursor-pointer px-4 text-muted hover:text-ink aria-selected:font-semibold aria-selected:text-ink aria-selected:shadow-[inset_0_-3px_0_var(--primary)]">{w(k)}</button>)}</div>
      {tab !== "chat" && <div role="tabpanel" id="tab-panel" aria-labelledby={`tab-${tab}`}><WorkspaceTools space={id} tab={tab} members={members} /></div>}
      {tab === "chat" && <div role="tabpanel" id="tab-panel" aria-labelledby="tab-chat" className="flex min-h-0 grow flex-col gap-4">
      <div role="log" aria-label={t("messages")} tabIndex={0} className="panel min-h-0 grow overflow-y-auto">
        {!messages.length && <p className="text-muted">{t("say-hello")}</p>}
        <ul className="grid gap-1.5">
          {messages.map((m, i) => {
            const own = m.authorId === myId;
            const before = messages[i - 1];
            const newDay = !before || day(before.createdAt) !== day(m.createdAt);
            // Several in a row from one person read as one turn, so the name is said once.
            const newTurn = newDay || before.authorId !== m.authorId;
            return (
              <Fragment key={m.id}>
                {newDay && <li className="my-3 flex items-center gap-3 text-[.9rem] text-muted before:h-px before:grow before:bg-line after:h-px after:grow after:bg-line">{day(m.createdAt)}</li>}
                <li className={`max-w-[min(85%,42rem)] rounded-md border px-4 py-2 wrap-anywhere ${newTurn && !newDay ? "mt-2.5" : ""} ${own ? "justify-self-end border-transparent bg-primary text-on-primary" : "justify-self-start bg-raised"}`}>
                  <p className={newTurn && !own ? "text-[.85rem] font-semibold text-brass-text" : "sr-only"}>{own ? t("you") : m.authorName}</p>
                  <p className="whitespace-pre-wrap">{m.body}</p>
                  <p className={`text-end text-[.8rem] tabular-nums ${own ? "" : "text-muted"}`}>{format.dateTime(new Date(m.createdAt), { timeStyle: "short" })}</p>
                </li>
              </Fragment>
            );
          })}
        </ul>
        <div ref={end} />
      </div>
      <Problem error={error} />
      <form className="flex items-end gap-3" onSubmit={(e) => { e.preventDefault(); send(); }}>
        <label className="grow"><span className="sr-only">{t("write")}</span>
          <textarea className="input block min-h-[46px]!" rows={1} maxLength={4000} placeholder={t("write")} value={text} onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(); } }} />
        </label>
        <button className="btn btn-primary" disabled={busy || !text.trim()}>{t("send")}</button>
      </form>
      </div>}
      <Modal open={leaving} onClose={() => setLeaving(false)} title={t("leave")}>
        <p>{projectId ? t("leave-project") : t("leave-text")}</p>
        <Problem error={error} />
        <button type="button" className="btn btn-danger mt-5" disabled={busy} onClick={() => run(async () => { await unwrap(api.POST("/api/v1/workspaces/{id}/leave", path)); await Promise.all(["workspaces", "requests", "matches"].map((k) => queries.invalidateQueries({ queryKey: [k] }))); router.push("/app/messages"); })}>{t("leave")}</button>
      </Modal>
    </div>
  );
}
