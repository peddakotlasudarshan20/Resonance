"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";
import { useState } from "react";
import { ThemeSwitch } from "@/components/theme-switch";
import { Empty, Modal, Problem, SelectField, TextArea, TextField, useAction } from "@/components/ui";
import { api, unwrap, type Schemas } from "@/lib/api/client";
import { useMe, useSession } from "@/lib/session";

export default function Settings() {
  const t = useTranslations("settings");
  const me = useMe();
  return (
    <div className="grid gap-6">
      <h1 className="title">{t("title")}</h1>
      <section className="panel"><h2 className="heading mb-4">{t("look")}</h2><ThemeSwitch /><p className="mt-5 text-muted">{t("language")}</p></section>
      <section className="panel"><h2 className="heading">{t("account")}</h2><p className="mt-2 break-all">{me.email}</p></section>
      <Verification />
      <Blocked />
      <Data />
    </div>
  );
}

function Verification() {
  const t = useTranslations("settings");
  const people = useTranslations("people");
  const format = useFormatter();
  const queries = useQueryClient();
  const list = useQuery({ queryKey: ["verification"], queryFn: () => unwrap(api.GET("/api/v1/me/verification")) });
  const [kind, setKind] = useState<Schemas["PersonVerificationInput"]["kind"]>("STUDENT");
  const [note, setNote] = useState("");
  const [url, setUrl] = useState("");
  const { busy, error, run } = useAction();
  return (
    <section id="verification" className="panel scroll-mt-6">
      <h2 className="heading">{t("verification")}</h2>
      <p className="mt-1 mb-5 prose-width text-muted">{t("verification-text")}</p>
      {!!list.data?.length && <ul className="mb-6 grid gap-2">{list.data.map((v) => <li key={v.id} className="border-b pb-2"><strong>{people(`kind-${v.kind}`)}</strong>, {format.dateTime(new Date(v.createdAt), { dateStyle: "medium" })}: {t(`status-${v.status}`)}{v.decisionNote && `. ${v.decisionNote}`}</li>)}</ul>}
      <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); void run(async () => { await unwrap(api.POST("/api/v1/me/verification", { body: { kind, note, url } })); setNote(""); setUrl(""); await queries.invalidateQueries({ queryKey: ["verification"] }); }); }}>
        <SelectField label={t("verify-kind")} value={kind} onChange={(e) => setKind(e.target.value as typeof kind)} options={(["STUDENT", "FACULTY", "RESEARCHER", "PROFESSIONAL"] as const).map((k) => [k, people(`kind-${k}`)] as const)} />
        <TextArea label={t("verify-note")} hint={t("verify-note-hint")} required maxLength={2000} value={note} onChange={(e) => setNote(e.target.value)} />
        <TextField label={t("verify-url")} type="url" value={url} error={error?.fields.url} onChange={(e) => setUrl(e.target.value)} />
        <Problem error={error} />
        <button className="btn justify-self-start" disabled={busy}>{t("verify-send")}</button>
      </form>
    </section>
  );
}

function Blocked() {
  const t = useTranslations("settings");
  const queries = useQueryClient();
  const list = useQuery({ queryKey: ["blocks"], queryFn: () => unwrap(api.GET("/api/v1/me/blocks")) });
  const { busy, error, run } = useAction();
  return (
    <section className="panel">
      <h2 className="heading mb-3">{t("blocked")}</h2>
      <Problem error={error ?? list.error} />
      {list.data?.length === 0 && <Empty title={t("nobody-blocked")} />}
      <ul className="grid gap-2">{list.data?.map((b) => (
        <li key={b.id} className="flex items-center justify-between gap-3 border-b pb-2"><span>{b.name}</span>
          <button type="button" className="btn" disabled={busy} onClick={() => run(async () => { await unwrap(api.DELETE("/api/v1/me/blocks/{userId}", { params: { path: { userId: b.id! } } })); await queries.invalidateQueries(); })}>{t("unblock")}</button></li>
      ))}</ul>
    </section>
  );
}

function Data() {
  const t = useTranslations("settings");
  const { leave } = useSession();
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);
  const [typed, setTyped] = useState("");
  const { busy, error, run } = useAction();
  const removal = useAction();
  return (
    <section className="panel">
      <h2 className="heading">{t("data")}</h2>
      <div className="mt-4 flex flex-wrap gap-3">
        <button type="button" className="btn" disabled={busy} onClick={() => run(async () => {
          const data = await unwrap(api.GET("/api/v1/me/export"));
          const a = document.createElement("a");
          a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
          a.download = "resonance-my-data.json";
          a.click();
          URL.revokeObjectURL(a.href);
        })}>{t("export")}</button>
        <button type="button" className="btn" disabled={busy} onClick={() => run(async () => { await unwrap(api.POST("/api/v1/me/sign-out-everywhere")); await leave(); router.push("/sign-in"); })}>{t("everywhere")}</button>
        <button type="button" className="btn" onClick={() => void leave()}>{t("sign-out")}</button>
        <button type="button" className="btn btn-danger" onClick={() => setDeleting(true)}>{t("delete")}</button>
      </div>
      <div className="mt-3"><Problem error={error} /></div>
      <Modal open={deleting} onClose={() => setDeleting(false)} title={t("delete-title")}>
        <p className="mb-4">{t("delete-text")}</p>
        <TextField label={t("delete-confirm")} value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" />
        <div className="mt-4 grid gap-4"><Problem error={removal.error} />
          <button type="button" className="btn btn-danger" disabled={removal.busy || typed.trim().toLowerCase() !== "delete"} onClick={() => removal.run(async () => { await unwrap(api.DELETE("/api/v1/me")); await leave(); router.push("/"); })}>{t("delete-forever")}</button></div>
      </Modal>
    </section>
  );
}
