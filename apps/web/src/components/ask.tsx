"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { api, unwrap } from "@/lib/api/client";
import { standing, useConnections } from "@/lib/collab";
import { useMe } from "@/lib/session";
import { Modal, Problem, SelectField, TextArea, useAction } from "./ui";

type Props = {
  toId: string; name: string; projectId?: string; className?: string;
  /** Also offers a project of your own to someone you already work with. */
  invite?: boolean;
};

/**
 * What can happen next between you and one person: ask, wait, answer, or open the workspace you already share.
 * With `projectId` it is about joining that project; without, it may offer one of your own.
 */
export function AskButton({ toId, name, projectId, className = "btn btn-primary", invite = false }: Props) {
  const t = useTranslations("collab");
  const links = useConnections();
  const [open, setOpen] = useState(false);
  const now = standing(links.data ?? [], toId, projectId);
  // If the list cannot be read, the button still works: the API refuses a second request in words.
  if (links.isPending) return <button type="button" className={className} disabled>{projectId ? t("ask-join") : t("ask")}</button>;
  if (now?.state === "SENT") return <p role="status" className="self-center text-good">{t("asked", { name })} <Link href="/app/messages" className="link">{t("see-request")}</Link></p>;
  if (now?.state === "RECEIVED") return <Link href="/app/messages" className={className}>{t("answer-request")}</Link>;
  return (
    <>
      {now?.state === "CONNECTED" ? <>
        <Link href={`/app/messages/${now.workspaceId}`} className={className}>{t("open-shared")}</Link>
        {invite && <button type="button" className="btn" onClick={() => setOpen(true)}>{t("invite-project")}</button>}
      </> : <button type="button" className={className} onClick={() => setOpen(true)}>{projectId ? t("ask-join") : t("ask")}</button>}
      <Modal open={open} onClose={() => setOpen(false)} title={t("ask-title", { name })}>
        <AskForm toId={toId} projectId={projectId} connected={now?.state === "CONNECTED"} onSent={() => setOpen(false)} />
      </Modal>
    </>
  );
}

function AskForm({ toId, projectId, connected, onSent }: { toId: string; projectId?: string; connected: boolean; onSent: () => void }) {
  const t = useTranslations("collab");
  const queries = useQueryClient();
  const myId = useMe().profile!.id;
  const [message, setMessage] = useState("");
  const [about, setAbout] = useState("");
  const { busy, error, run } = useAction();
  const mine = useQuery({ queryKey: ["projects", "", "", true, 0], enabled: !projectId, queryFn: () => unwrap(api.GET("/api/v1/projects", { params: { query: { mine: true, page: 0 } } })) });
  const own = (mine.data?.items ?? []).filter((p) => p.ownerId === myId);
  // Someone you already share a workspace with can only be asked about a project.
  if (connected && mine.data && !own.length) return <><p>{t("no-own-projects")}</p><Link href="/app/projects/new" className="btn btn-primary mt-5">{t("new-project")}</Link></>;
  return (
    <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); void run(async () => {
      await unwrap(api.POST("/api/v1/requests", { body: { toId, projectId: projectId ?? (about || undefined), message } }));
      await queries.invalidateQueries({ queryKey: ["requests"] });
      onSent();
    }); }}>
      {!projectId && own.length > 0 && <SelectField label={connected ? t("which-project") : t("about")} required={connected} value={about} onChange={(e) => setAbout(e.target.value)} options={[["", connected ? t("choose-project") : t("about-none")], ...own.map((p) => [p.id, p.title] as const)]} />}
      <TextArea label={t("purpose")} hint={t("purpose-hint")} required maxLength={1000} value={message} onChange={(e) => setMessage(e.target.value)} />
      <Problem error={error} />
      <button className="btn btn-primary" disabled={busy || !message.trim() || (connected && !about)}>{t("send-request")}</button>
    </form>
  );
}
