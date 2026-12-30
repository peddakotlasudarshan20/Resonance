"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Empty, Problem, SelectField, TextArea, TextField, useAction } from "@/components/ui";
import { api, unwrap } from "@/lib/api/client";
import type { PaperKind } from "@/lib/api/network";

const KINDS: PaperKind[] = ["PAPER", "REVIEW", "CONFERENCE", "ARTICLE", "REPORT", "OTHER"];

export default function PublicationsPage() {
  const t = useTranslations("publications");
  return (
    <div className="grid gap-6">
      <div><h1 className="title">{t("title")}</h1><p className="mt-1 prose-width text-muted">{t("intro")}</p></div>
      <Publications />
      <Achievements />
    </div>
  );
}

function Publications() {
  const t = useTranslations("publications");
  const queries = useQueryClient();
  const list = useQuery({ queryKey: ["publications"], queryFn: () => unwrap(api.GET("/api/v1/me/publications")) });
  const [title, setTitle] = useState("");
  const [authors, setAuthors] = useState("");
  const [venue, setVenue] = useState("");
  const [year, setYear] = useState("");
  const [url, setUrl] = useState("");
  const [kind, setKind] = useState<PaperKind>("PAPER");
  const [summary, setSummary] = useState("");
  const n = useTranslations("network");
  const { busy, error, run } = useAction();
  const invalidate = () => queries.invalidateQueries({ queryKey: ["publications"] });
  return (
    <section className="panel scroll-mt-6">
      <h2 className="heading mb-4">{t("pubs-title")}</h2>
      <Problem error={error ?? list.error} />
      {list.data?.length === 0 && <Empty title={t("pubs-empty")} />}
      <ul className="mb-6 grid gap-3">
        {list.data?.map((p) => (
          <li key={p.id} className="lift flex items-start justify-between gap-3 border-b pb-3">
            <div>
              <p className="font-medium">{p.title}</p>
              <p className="text-muted">{[n(`paper-${p.kind}`), p.authors, p.venue, p.year].filter(Boolean).join(", ")}</p>
              {p.url && <a href={p.url} target="_blank" rel="noopener noreferrer nofollow" className="link break-all">{p.url}</a>}
            </div>
            <button type="button" className="btn shrink-0" disabled={busy} onClick={() => run(async () => { await unwrap(api.DELETE("/api/v1/me/publications/{id}", { params: { path: { id: p.id! } } })); await invalidate(); })}>{t("remove-pub")}</button>
          </li>
        ))}
      </ul>
      <form className="grid gap-4 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); void run(async () => {
        await unwrap(api.POST("/api/v1/me/publications", { body: { title, authors, venue, year: year ? Number(year) : undefined, url: url || undefined, kind, summary } }));
        setTitle(""); setAuthors(""); setVenue(""); setYear(""); setUrl(""); setSummary(""); await invalidate();
      }); }}>
        <div className="sm:col-span-2"><TextField label={t("pub-title")} required maxLength={300} value={title} onChange={(e) => setTitle(e.target.value)} /></div>
        <SelectField label={n("kind")} value={kind} onChange={(e) => setKind(e.target.value as PaperKind)} options={KINDS.map((k) => [k, n(`paper-${k}`)] as const)} />
        <TextField label={t("pub-authors")} hint={t("pub-authors-hint")} maxLength={500} value={authors} onChange={(e) => setAuthors(e.target.value)} />
        <TextField label={t("pub-venue")} maxLength={300} value={venue} onChange={(e) => setVenue(e.target.value)} />
        <TextField label={t("pub-year")} type="number" min={1900} max={2100} value={year} onChange={(e) => setYear(e.target.value)} />
        <div className="sm:col-span-2"><TextField label={t("pub-url")} type="url" value={url} onChange={(e) => setUrl(e.target.value)} /></div>
        <div className="sm:col-span-2"><TextArea label={n("abstract")} hint={n("abstract-hint")} maxLength={3000} value={summary} onChange={(e) => setSummary(e.target.value)} /></div>
        <div className="sm:col-span-2"><button className="btn btn-primary" disabled={busy || !title.trim()}>{t("add-pub")}</button></div>
      </form>
    </section>
  );
}

function Achievements() {
  const t = useTranslations("publications");
  const queries = useQueryClient();
  const list = useQuery({ queryKey: ["achievements"], queryFn: () => unwrap(api.GET("/api/v1/me/achievements")) });
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [year, setYear] = useState("");
  const { busy, error, run } = useAction();
  const invalidate = () => queries.invalidateQueries({ queryKey: ["achievements"] });
  return (
    <section className="panel scroll-mt-6">
      <h2 className="heading mb-4">{t("ach-title")}</h2>
      <Problem error={error ?? list.error} />
      {list.data?.length === 0 && <Empty title={t("ach-empty")} />}
      <ul className="mb-6 grid gap-3">
        {list.data?.map((a) => (
          <li key={a.id} className="lift flex items-start justify-between gap-3 border-b pb-3">
            <div>
              <p className="font-medium">{a.title}{a.year ? ` (${a.year})` : ""}</p>
              {a.description && <p className="text-muted">{a.description}</p>}
            </div>
            <button type="button" className="btn shrink-0" disabled={busy} onClick={() => run(async () => { await unwrap(api.DELETE("/api/v1/me/achievements/{id}", { params: { path: { id: a.id! } } })); await invalidate(); })}>{t("remove-ach")}</button>
          </li>
        ))}
      </ul>
      <form className="grid gap-4 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); void run(async () => {
        await unwrap(api.POST("/api/v1/me/achievements", { body: { title, description, year: year ? Number(year) : undefined } }));
        setTitle(""); setDescription(""); setYear(""); await invalidate();
      }); }}>
        <div className="sm:col-span-2"><TextField label={t("ach-name")} required maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} /></div>
        <div className="sm:col-span-2"><TextField label={t("ach-description")} maxLength={1000} value={description} onChange={(e) => setDescription(e.target.value)} /></div>
        <TextField label={t("ach-year")} type="number" min={1900} max={2100} value={year} onChange={(e) => setYear(e.target.value)} />
        <div className="sm:col-span-2"><button className="btn btn-primary" disabled={busy || !title.trim()}>{t("add-ach")}</button></div>
      </form>
    </section>
  );
}
