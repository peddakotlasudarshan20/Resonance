"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";
import { useState } from "react";
import { AskButton } from "@/components/ask";
import { ProjectForm } from "@/components/project-form";
import { StageBar, StageList } from "@/components/stages";
import { Loading, Modal, Problem, SelectField, TextArea, TextField, useAction } from "@/components/ui";
import { api, call, unwrap, type Schemas } from "@/lib/api/client";

type Project = Schemas["ProjectView"];
type Kind = Schemas["ProjectUpdateInput"]["kind"];

export default function ProjectPage() {
  const { id } = useParams<{ id: string }>();
  const project = useQuery({ queryKey: ["project", id], refetchInterval: 10_000, queryFn: () => unwrap(api.GET("/api/v1/projects/{id}", { params: { path: { id } } })) });
  if (project.error) return <Problem error={project.error} />;
  return project.data ? <View p={project.data} /> : <Loading />;
}

function View({ p }: { p: Project }) {
  const t = useTranslations("collab");
  const format = useFormatter();
  const router = useRouter();
  const queries = useQueryClient();
  const [dialog, setDialog] = useState<"edit" | "delete" | null>(null);
  const { busy, error, run } = useAction();
  const { stages } = p.track;
  const at = stages.findIndex((s) => s.code === p.stage);
  const refresh = () => Promise.all([queries.invalidateQueries({ queryKey: ["project", p.id] }), queries.invalidateQueries({ queryKey: ["projects"] })]);
  const path = { params: { path: { id: p.id } } };
  return (
    <div className="grid gap-8 wrap-anywhere">
      <header className="masthead">
        <p className="text-muted">{[p.field?.name, p.track.name, t(`see-${p.visibility as "MEMBERS" | "TEAM"}`)].filter(Boolean).join(", ")}</p>
        <h1 className="title mt-1">{p.title}</h1>
        <p className="mt-4 font-semibold text-brass-text">{t("stage-now", { n: at + 1, total: stages.length, stage: stages[at]!.name })}</p>
        <StageBar step={at + 1} steps={stages.length} className="mt-2" />
        {p.industryOpen && p.onTeam && <p className="mt-2">{t("industry-on")}</p>}
        <p className="mt-2 text-muted">{stages[at]!.needsLink ? t("claimed") : t("not-proven")}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          {p.workspaceId && <Link href={`/app/messages/${p.workspaceId}`} className="btn btn-primary">{t("open-workspace")}</Link>}
          {!p.onTeam && <AskButton toId={p.ownerId} projectId={p.id} name={p.team.find((m) => m.id === p.ownerId)?.name ?? ""} />}
          {p.mine && <button type="button" className="btn" onClick={() => setDialog("edit")}>{t("edit")}</button>}
          {p.mine && <button type="button" className="btn btn-danger" onClick={() => setDialog("delete")}>{t("delete")}</button>}
        </div>
      </header>

      <div className="grid gap-8 lg:grid-cols-[1.6fr_1fr]">
        <div className="grid content-start gap-6">
          {(["problem", "objective", "description"] as const).filter((k) => p[k]).map((k) => <section key={k}><h2 className="heading">{t(k)}</h2><p className="mt-1 whitespace-pre-wrap">{p[k]}</p></section>)}
          {p.onTeam && <AddUpdate p={p} done={refresh} />}
          <section>
            <h2 className="heading mb-3">{t("history")}</h2>
            {!p.updates.length ? <p className="text-muted">{t("no-updates")}</p> : (
              <ol className="grid gap-3">
                {p.updates.map((u) => (
                  <li key={u.id} className="panel">
                    <p className="text-muted">{u.authorName ?? t("former")} · {format.dateTime(new Date(u.createdAt), { dateStyle: "medium", timeStyle: "short" })}</p>
                    <p className="mt-1 font-semibold">{u.stageName} · {t(`kind-${u.kind}`)}</p>
                    <p className="mt-1 whitespace-pre-wrap">{u.body}</p>
                    {u.link && <a href={u.link} target="_blank" rel="noopener noreferrer nofollow" className="link mt-1 inline-flex min-h-11 items-center break-all">{t("see-evidence")}</a>}
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>
        <aside className="grid content-start gap-6">
          <section className="panel"><h2 className="heading">{t("journey")}</h2><StageList project={p} /></section>
          <section className="panel"><h2 className="heading">{t("team")}</h2><ul className="mt-2">{p.team.map((m) => <li key={m.id}><Link href={`/app/people/${m.id}`} className="link inline-flex min-h-11 items-center">{m.name}</Link>{m.id === p.ownerId && <span className="text-muted"> {t("owner")}</span>}</li>)}</ul></section>
          <Related id={p.id} />
          {p.skills.length > 0 && <section className="panel"><h2 className="heading">{t("looking-for")}</h2><ul className="mt-3 flex flex-wrap gap-2">{p.skills.map((s) => <li key={s.id} className="tag tag-need">{s.name}</li>)}</ul></section>}
        </aside>
      </div>

      <Modal open={dialog === "edit"} onClose={() => setDialog(null)} title={t("edit")}>
        <ProjectForm action={t("save")} start={{ track: p.track.code, title: p.title, problem: p.problem, description: p.description, objective: p.objective, visibility: p.visibility, industryOpen: p.industryOpen, fieldId: p.field?.id, skillIds: p.skills.map((s) => s.id!) }}
          onSave={async (body) => { await unwrap(api.PUT("/api/v1/projects/{id}", { ...path, body })); await refresh(); setDialog(null); }} />
      </Modal>
      <Modal open={dialog === "delete"} onClose={() => setDialog(null)} title={t("delete-title")}>
        <p>{t("delete-text")}</p>
        <Problem error={error} />
        <button type="button" className="btn btn-danger mt-5" disabled={busy} onClick={() => run(async () => { await unwrap(api.DELETE("/api/v1/projects/{id}", path)); await queries.invalidateQueries({ queryKey: ["projects"] }); router.push("/app/projects"); })}>{t("delete")}</button>
      </Modal>
    </div>
  );
}

/** Pointing at nearby work is an introduction. It never says that one is a copy of the other. */
function Related({ id }: { id: string }) {
  const t = useTranslations("collab");
  const list = useQuery({ queryKey: ["project", id, "related"], queryFn: () => call<Schemas["ProjectCard"][]>("GET", `/projects/${id}/related`) });
  if (!list.data?.length) return null;
  return <section className="panel"><h2 className="heading">{t("related")}</h2><p className="text-[.95rem] text-muted">{t("related-text")}</p><ul className="mt-2">{list.data.map((r) => <li key={r.id} className="border-t py-2.5"><Link href={`/app/projects/${r.id}`} className="link">{r.title}</Link><span className="block text-[.95rem] text-muted">{t("by", { name: r.ownerName })}, {r.stageName}</span></li>)}</ul></section>;
}

function AddUpdate({ p, done }: { p: Project; done: () => Promise<unknown> }) {
  const t = useTranslations("collab");
  // Nothing chosen means the stage the project is at, even if that moves while this form is open.
  const [moveTo, setMoveTo] = useState<string | null>(null);
  const stage = p.track.stages.find((s) => s.code === (moveTo ?? p.stage)) ?? p.track.stages[0]!;
  const moving = stage.code !== p.stage;
  const [kind, setKind] = useState<Kind>("NOTE");
  const [body, setBody] = useState("");
  const [link, setLink] = useState("");
  const { busy, error, run } = useAction();
  return (
    <form className="panel grid gap-4" onSubmit={(e) => { e.preventDefault(); void run(async () => {
      await unwrap(api.POST("/api/v1/projects/{id}/updates", { params: { path: { id: p.id } }, body: { stage: p.mine && moving ? stage.code : undefined, kind, body, link: link.trim() } }));
      setBody(""); setLink(""); setKind("NOTE");
      await done();
      setMoveTo(null);
    }); }}>
      <h2 className="heading">{t("add-update")}</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        {p.mine && <SelectField label={t("stage")} value={stage.code} onChange={(e) => { setMoveTo(e.target.value); const needs = p.track.stages.find((s) => s.code === e.target.value)?.needsKind; if (needs) setKind(needs as Kind); }} options={p.track.stages.map((s, i) => [s.code, `${i + 1}. ${s.name}`] as const)} />}
        <SelectField label={t("kind")} value={kind} onChange={(e) => setKind(e.target.value as Kind)} options={(p.track.kinds as Kind[]).map((k) => [k, t(`kind-${k}`)] as const)} />
      </div>
      <TextArea label={t("what-happened")} required maxLength={4000} value={body} onChange={(e) => setBody(e.target.value)} />
      <TextField label={t("link")} hint={moving && stage.needsLink ? t("link-needed", { stage: stage.name }) : t("link-hint")} type="url" maxLength={500} value={link} error={error?.fields.link} onChange={(e) => setLink(e.target.value)} />
      <Problem error={error} />
      <button className="btn btn-primary" disabled={busy || !body.trim()}>{t("add-update")}</button>
    </form>
  );
}
