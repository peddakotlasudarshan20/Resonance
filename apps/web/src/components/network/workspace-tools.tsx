"use client";

import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { call, download } from "@/lib/api/client";
import type { FileView, Note, Task } from "@/lib/api/network";
import { useRefresh, useTools } from "@/lib/network";
import { Empty, Loading, Modal, Problem, SelectField, TextArea, TextField, useAction } from "../ui";
import { When } from "./when";

type Person = { id?: string; name?: string };
const SOUND = /\.(webm|ogg|m4a|mp3|wav)$/i;
const IMAGE = /\.(png|jpe?g|gif|webp)$/i;

export function WorkspaceTools({ space, tab, members }: { space: string; tab: "tasks" | "notes" | "files"; members: Person[] }) {
  const tools = useTools(space, true);
  if (tools.error) return <Problem error={tools.error} retry={() => void tools.refetch()} />;
  if (!tools.data) return <Loading />;
  return tab === "tasks" ? <Tasks space={space} list={tools.data.tasks} members={members} /> : tab === "notes" ? <Notes space={space} list={tools.data.notes} /> : <Files space={space} list={tools.data.files} />;
}

function Tasks({ space, list, members }: { space: string; list: Task[]; members: Person[] }) {
  const t = useTranslations("tools");
  const format = useFormatter();
  const refresh = useRefresh();
  const [form, setForm] = useState({ title: "", assigneeId: "", dueOn: "" });
  const { busy, error, run } = useAction();
  const save = (x: Task, part: Partial<Task>) => run(async () => { const n = { ...x, ...part }; await call("PUT", `/workspaces/${space}/tasks/${x.id}`, { title: n.title, assigneeId: n.assigneeId ?? null, dueOn: n.dueOn ?? null, done: n.done }); await refresh("tools"); });
  return (
    <div className="grid content-start gap-4">
      <form className="panel grid items-end gap-3 sm:grid-cols-[2fr_1.2fr_1fr_auto]" onSubmit={(e) => { e.preventDefault(); void run(async () => { await call("POST", `/workspaces/${space}/tasks`, { title: form.title, assigneeId: form.assigneeId || null, dueOn: form.dueOn || null, done: false }); setForm({ title: "", assigneeId: "", dueOn: "" }); await refresh("tools"); }); }}>
        <TextField label={t("task")} required maxLength={200} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        <SelectField label={t("who")} value={form.assigneeId} onChange={(e) => setForm({ ...form, assigneeId: e.target.value })} options={[["", t("anyone")], ...members.map((m) => [m.id!, m.name!] as const)]} />
        <TextField label={t("due")} type="date" value={form.dueOn} onChange={(e) => setForm({ ...form, dueOn: e.target.value })} />
        <button className="btn btn-primary" disabled={busy || !form.title.trim()}>{t("add")}</button>
      </form>
      <Problem error={error} />
      {!list.length ? <Empty title={t("no-tasks")}>{t("no-tasks-text")}</Empty> : (
        <ul className="panel divide-y p-0">{list.map((x) => (
          <li key={x.id} className="flex items-center gap-3 px-4 py-2 wrap-anywhere">
            <label className="flex min-h-11 grow cursor-pointer items-center gap-3"><input type="checkbox" className="h-6 w-6 shrink-0 accent-[var(--primary)]" checked={x.done} disabled={busy} onChange={() => void save(x, { done: !x.done })} /><span className={x.done ? "text-muted line-through" : ""}>{x.title}<span className="block text-[.92rem] text-muted no-underline">{[x.assigneeName ?? t("anyone"), x.dueOn && t("due-on", { date: format.dateTime(new Date(x.dueOn), { dateStyle: "medium" }) })].filter(Boolean).join(", ")}</span></span></label>
            <button type="button" className="btn btn-quiet px-3" disabled={busy} onClick={() => run(async () => { await call("DELETE", `/workspaces/${space}/tasks/${x.id}`); await refresh("tools"); })}>{t("delete")}<span className="sr-only"> {x.title}</span></button>
          </li>
        ))}</ul>
      )}
    </div>
  );
}

function Notes({ space, list }: { space: string; list: Note[] }) {
  const t = useTranslations("tools");
  const refresh = useRefresh();
  const [editing, setEditing] = useState<{ id?: string; title: string; body: string; version: number } | null>(null);
  const { busy, error, run, setError } = useAction();
  const close = () => { setEditing(null); setError(null); };
  return (
    <div className="grid content-start gap-4">
      <button type="button" className="btn btn-primary justify-self-start" onClick={() => setEditing({ title: "", body: "", version: 0 })}>{t("new-note")}</button>
      {!list.length ? <Empty title={t("no-notes")}>{t("no-notes-text")}</Empty> : <ul className="grid gap-4 md:grid-cols-2">{list.map((n) => (
        <li key={n.id}><button type="button" className="panel pressable h-full w-full cursor-pointer text-start wrap-anywhere" onClick={() => setEditing({ id: n.id, title: n.title, body: n.body, version: n.version })}><span className="heading block font-semibold">{n.title}</span><span className="mt-1 line-clamp-5 whitespace-pre-line">{n.body}</span><span className="mt-3 block text-[.92rem] text-muted">{n.editorName} <When at={n.updatedAt} /></span></button></li>
      ))}</ul>}
      <Modal open={!!editing} onClose={close} title={editing?.id ? t("edit-note") : t("new-note")}>
        {editing && <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); void run(async () => { const body = { title: editing.title, body: editing.body, version: editing.version }; await call(editing.id ? "PUT" : "POST", `/workspaces/${space}/notes${editing.id ? `/${editing.id}` : ""}`, body); await refresh("tools"); close(); }); }}>
          <TextField label={t("title")} required maxLength={160} value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} />
          <TextArea label={t("text")} rows={12} maxLength={20000} value={editing.body} onChange={(e) => setEditing({ ...editing, body: e.target.value })} />
          <Problem error={error} />
          <div className="flex flex-wrap justify-between gap-3"><button className="btn btn-primary" disabled={busy}>{t("save")}</button>{editing.id && <button type="button" className="btn btn-danger" disabled={busy} onClick={() => run(async () => { await call("DELETE", `/workspaces/${space}/notes/${editing.id}`); await refresh("tools"); close(); })}>{t("delete")}</button>}</div>
        </form>}
      </Modal>
    </div>
  );
}

function Files({ space, list }: { space: string; list: FileView[] }) {
  const t = useTranslations("tools");
  const format = useFormatter();
  const refresh = useRefresh();
  const [preview, setPreview] = useState<{ id: string; url: string; kind: "sound" | "image" } | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const [recording, setRecording] = useState(false);
  const { busy, error, run, setError } = useAction();
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview.url); }, [preview]);
  useEffect(() => () => recorder.current?.stream.getTracks().forEach((x) => x.stop()), []);
  const send = (name: string, blob: Blob) => run(async () => { await call("POST", `/workspaces/${space}/files?name=${encodeURIComponent(name)}`, blob); await refresh("tools"); });
  const open = (f: FileView) => run(async () => {
    const blob = await download(`/workspaces/${space}/files/${f.id}`);
    if (SOUND.test(f.name) || IMAGE.test(f.name)) { setPreview({ id: f.id, url: URL.createObjectURL(blob), kind: SOUND.test(f.name) ? "sound" : "image" }); return; }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = f.name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
  });
  const record = async () => {
    if (recording) { recorder.current?.stop(); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const type = ["audio/webm", "audio/mp4"].find((x) => MediaRecorder.isTypeSupported(x)) ?? "";
      const r = new MediaRecorder(stream, type ? { mimeType: type, audioBitsPerSecond: 48_000 } : undefined);
      const parts: Blob[] = [];
      r.ondataavailable = (e) => parts.push(e.data);
      r.onstop = () => { stream.getTracks().forEach((x) => x.stop()); setRecording(false); void send(`${t("voice-name")} ${new Date().toISOString().slice(0, 16).replace("T", " ").replace(":", ".")}.${type === "audio/mp4" ? "m4a" : "webm"}`, new Blob(parts, { type })); };
      r.start(); recorder.current = r; setRecording(true);
      setTimeout(() => r.state === "recording" && r.stop(), 5 * 60_000);
    } catch { setError({ message: t("no-microphone") } as never); }
  };
  return (
    <div className="grid content-start gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <label className={`btn btn-primary has-focus-visible:outline-3 has-focus-visible:outline-primary ${busy ? "opacity-55" : ""}`}>{busy ? t("working") : t("share-file")}<input type="file" className="sr-only" disabled={busy} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void send(f.name, f); }} /></label>
        <button type="button" aria-pressed={recording} className={`btn ${recording ? "btn-danger" : ""}`} disabled={busy} onClick={() => void record()}>{recording ? t("stop-voice") : t("voice")}</button>
        <p className="hint">{t("file-hint")}</p>
      </div>
      <Problem error={error} />
      {!list.length ? <Empty title={t("no-files")}>{t("no-files-text")}</Empty> : <ul className="panel divide-y p-0">{list.map((f) => (
        <li key={f.id} className="px-4 py-2.5 wrap-anywhere">
          <div className="flex flex-wrap items-center gap-x-3"><div className="min-w-0 grow basis-56"><p className="font-semibold">{f.name}</p><p className="text-[.92rem] text-muted">{f.uploaderName}, {format.number(Math.max(1, Math.round(f.size / 1024)))} KB, <When at={f.createdAt} /></p></div>
            <button type="button" className="btn btn-quiet px-3" disabled={busy} onClick={() => void open(f)}>{SOUND.test(f.name) ? t("play") : IMAGE.test(f.name) ? t("view") : t("download")}<span className="sr-only"> {f.name}</span></button>
            {f.mine && <button type="button" className="btn btn-quiet px-3" disabled={busy} onClick={() => run(async () => { await call("DELETE", `/workspaces/${space}/files/${f.id}`); await refresh("tools"); })}>{t("delete")}<span className="sr-only"> {f.name}</span></button>}</div>
          {/* eslint-disable-next-line @next/next/no-img-element -- a private file held in memory */}
          {preview?.id === f.id && (preview.kind === "sound" ? <audio controls autoPlay src={preview.url} className="my-2 w-full" /> : <img src={preview.url} alt={f.name} className="my-2 max-h-[28rem] rounded-md" />)}
        </li>
      ))}</ul>}
    </div>
  );
}
