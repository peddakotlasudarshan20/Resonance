"use client";

import { useFormatter, useTranslations } from "next-intl";
import type { Schemas } from "@/lib/api/client";

/** How far along, as one segment for each stage. The words beside it say the same thing, so it is hidden from screen readers. */
export function StageBar({ step, steps, className = "" }: { step: number; steps: number; className?: string }) {
  return (
    <span aria-hidden="true" className={`flex gap-1 ${className}`}>
      {Array.from({ length: steps }, (_, i) => <span key={i} className={`h-2 grow rounded-[2px] ${i < step ? "bg-primary" : "bg-line"}`} />)}
    </span>
  );
}

/** Every stage of the project's own track, with the evidence linked to it. */
export function StageList({ project: p }: { project: Schemas["ProjectView"] }) {
  const t = useTranslations("collab");
  const format = useFormatter();
  const at = p.track.stages.findIndex((s) => s.code === p.stage);
  return (
    <ol className="mt-4">
      {p.track.stages.map((s, i) => {
        const linked = p.updates.filter((u) => u.stage === s.code && u.link);
        const last = i === p.track.stages.length - 1;
        return (
          <li key={s.code} aria-current={i === at ? "step" : undefined} className="relative grid grid-cols-[2rem_1fr] gap-x-3 pb-4 last:pb-0">
            {!last && <span aria-hidden="true" className={`absolute top-8 bottom-0 left-[calc(1rem-1px)] w-0.5 ${i < at ? "bg-brass" : "bg-line"}`} />}
            <span aria-hidden="true" className={`grid h-8 w-8 place-items-center rounded-full border text-[.85rem] font-semibold tabular-nums ${i < at ? "border-brass bg-brass text-ground" : i === at ? "border-primary bg-primary text-on-primary" : "border-edge text-muted"}`}>
              {i < at ? <svg viewBox="0 0 12 12" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2.500 6.500l2.500 2.500 4.500-6" /></svg> : i + 1}
            </span>
            <div className="min-w-0 pt-1">
              <p className={i === at ? "font-semibold" : i > at ? "text-muted" : ""}>{s.name}{i < at && <span className="sr-only"> {t("step-done")}</span>}</p>
              {i === at && <p className="text-[.92rem] text-muted">{t("step-now")}</p>}
              {i > at && s.needsLink && <p className="text-[.92rem] text-muted">{t("step-needs-link")}</p>}
              {linked.map((u) => <a key={u.id} href={u.link} target="_blank" rel="noopener noreferrer nofollow" className="link flex min-h-11 items-center">{t("evidence-on", { date: format.dateTime(new Date(u.createdAt), { dateStyle: "medium" }) })}</a>)}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
