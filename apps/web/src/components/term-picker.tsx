"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useId, useState } from "react";
import { api, unwrap, type Schemas } from "@/lib/api/client";
import { matcher } from "@/lib/filter";
import { Problem, useAction } from "./ui";

type Option = { id: string; name: string; group?: string };
type Props = {
  label: string; hint?: string; options: Option[]; value: string[]; max: number; onChange: (ids: string[]) => void;
  /** Lets a member add something that is missing. It works for them at once and is checked for everyone else. */
  add?: { kind: Schemas["TermInput"]["kind"]; fieldId?: string };
  /** For very long lists, how many to show before anything is typed. Without it, everything is there to see. */
  shown?: number;
};

export function TermPicker({ label, hint, options, value, max, onChange, add, shown = Infinity }: Props) {
  const t = useTranslations("picker");
  const id = useId();
  const [q, setQ] = useState("");
  const [group, setGroup] = useState("");
  const queries = useQueryClient();
  const { busy, error, run } = useAction();
  const needle = q.trim().toLowerCase();
  const picked = options.filter((o) => value.includes(o.id));
  const headings = [...new Set(options.flatMap((o) => o.group ?? []))];
  // Typing looks everywhere, whichever heading is open.
  const fits = matcher(needle, options.flatMap((o) => [o.name, o.group ?? ""]));
  const found = options.filter((o) => !value.includes(o.id) && (needle ? fits(o.name) || (!!o.group && fits(o.group)) : !group || o.group === group));
  const list = found.slice(0, needle ? Math.max(shown, 80) : shown);
  const groups = [...new Set(list.map((o) => o.group ?? ""))];
  const full = value.length >= max;
  const canAdd = add && needle.length > 1 && !options.some((o) => o.name.toLowerCase() === needle);

  return (
    <div role="group" aria-labelledby={`${id}l`}>
      <label id={`${id}l`} htmlFor={id} className="field-label">{label}</label>
      {hint && <p className="hint mb-1.5">{hint}</p>}
      {picked.length > 0 && (
        <ul className="mb-3 flex flex-wrap gap-2">
          {picked.map((o) => (
            <li key={o.id}>
              <button type="button" className="chip" aria-pressed="true" onClick={() => onChange(value.filter((v) => v !== o.id))}>
                {o.name}<svg viewBox="0 0 12 12" className="h-3 w-3" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M2 2l8 8M10 2l-8 8" /></svg>
                <span className="sr-only">{t("remove")}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <input id={id} className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("search")} autoComplete="off" maxLength={60}
        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); const first = found[0]; if (needle && first && !full) { onChange([...value, (found.find((o) => o.name.toLowerCase().startsWith(needle)) ?? first).id]); setQ(""); } } }} />
      {headings.length > 2 && !full && !needle && (
        <label className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1"><span className="text-muted">{t("groups")}</span>
          <select className="input sm:w-auto" value={group} onChange={(e) => setGroup(e.target.value)}><option value="">{t("all")} ({options.length})</option>{headings.map((g) => <option key={g} value={g}>{g} ({options.filter((o) => o.group === g).length})</option>)}</select>
        </label>
      )}
      {!full && needle && !list.length && <p className="hint mt-3">{t("none")}</p>}
      {full ? <p className="hint mt-3">{t("full", { max })}</p> : list.length > 0 && (
        <div className={`mt-3 grid gap-4 ${list.length > 24 ? "max-h-[26rem] overflow-y-auto rounded-md border p-3" : ""}`}>
          {groups.map((g) => (
            <div key={g} role={g ? "group" : undefined} aria-label={g || undefined}>
              {g && <p className="mb-2 font-semibold">{g}</p>}
              <div className="flex flex-wrap gap-2">
                {list.filter((o) => (o.group ?? "") === g).map((o) => (
                  <button key={o.id} type="button" className="chip" aria-pressed="false" onClick={() => { onChange([...value, o.id]); setQ(""); }}>{o.name}</button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
      <div className="mt-2 flex flex-wrap gap-2">
        {!full && canAdd && (
          <button type="button" className="chip border-dashed" disabled={busy} onClick={() => run(async () => {
            const term = await unwrap(api.POST("/api/v1/terms", { body: { kind: add.kind, fieldId: add.fieldId, name: q.trim() } }));
            await queries.invalidateQueries({ queryKey: ["reference"] });
            onChange([...value, term.id]);
            setQ("");
          })}>{t("add", { name: q.trim() })}</button>
        )}
      </div>
      {!full && !needle && found.length > shown && <p className="hint mt-2">{t("more", { count: found.length - shown })}</p>}
      <Problem error={error} />
    </div>
  );
}
