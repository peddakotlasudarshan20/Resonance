"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { api, unwrap } from "@/lib/api/client";
import { useMe } from "@/lib/session";
import { Modal, Problem, SelectField, TextArea, useAction } from "./ui";

/** A request to work together. With `projectId` it asks to join that project; without, it may offer one of your own. */
export function AskButton({ toId, name, projectId, className = "btn btn-primary" }: { toId: string; name: string; projectId?: string; className?: string }) {
  const t = useTranslations("collab");
  const queries = useQueryClient();
  const myId = useMe().profile!.id;
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState(false);
  const [message, setMessage] = useState("");
  const [about, setAbout] = useState("");
  const { busy, error, run } = useAction();
  const mine = useQuery({ queryKey: ["projects", "", "", true, 0], enabled: open && !projectId, queryFn: () => unwrap(api.GET("/api/v1/projects", { params: { query: { mine: true, page: 0 } } })) });
  const own = (mine.data?.items ?? []).filter((p) => p.ownerId === myId);
  if (sent) return <p role="status" className="self-center text-good">{t("asked", { name })}</p>;
  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>{projectId ? t("ask-join") : t("ask")}</button>
      <Modal open={open} onClose={() => setOpen(false)} title={t("ask-title", { name })}>
        <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); void run(async () => {
          await unwrap(api.POST("/api/v1/requests", { body: { toId, projectId: projectId ?? (about || undefined), message } }));
          await queries.invalidateQueries({ queryKey: ["requests"] });
          setOpen(false);
          setSent(true);
        }); }}>
          {!projectId && own.length > 0 && <SelectField label={t("about")} value={about} onChange={(e) => setAbout(e.target.value)} options={[["", t("about-none")], ...own.map((p) => [p.id, p.title] as const)]} />}
          <TextArea label={t("purpose")} hint={t("purpose-hint")} required maxLength={1000} value={message} onChange={(e) => setMessage(e.target.value)} />
          <Problem error={error} />
          <button className="btn btn-primary" disabled={busy || !message.trim()}>{t("send-request")}</button>
        </form>
      </Modal>
    </>
  );
}
