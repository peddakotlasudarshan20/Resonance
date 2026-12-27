import Link from "next/link";
import { useTranslations } from "next-intl";
import type { Schemas } from "@/lib/api/client";
import { StageBar } from "./stages";
import { Tilt } from "./tilt";

export function ProjectCard({ project: p, as: H = "h3" }: { project: Schemas["ProjectCard"]; as?: "h2" | "h3" }) {
  const t = useTranslations("collab");
  return (
    <article className="h-full"><Tilt className="panel lift flex h-full flex-col gap-2 wrap-anywhere">
      <H className="heading"><Link href={`/app/projects/${p.id}`} className="hover:underline">{p.title}</Link></H>
      <p className="text-muted">{[p.fieldName, t("by", { name: p.ownerName }), t("people-count", { count: p.people ?? 1 })].filter(Boolean).join(" · ")}</p>
      {p.problem && <p className="line-clamp-3">{p.problem}</p>}
      {p.skills.length > 0 && <div><p className="text-[.92rem] text-muted">{t("looking-for")}</p><ul className="mt-1.5 flex flex-wrap gap-1.5">{p.skills.slice(0, 5).map((s) => <li key={s} className="tag border-dashed border-edge">{s}</li>)}{p.skills.length > 5 && <li className="tag">{t("more", { count: p.skills.length - 5 })}</li>}</ul></div>}
      <div className="mt-auto pt-3">
        <StageBar step={p.step!} steps={p.steps!} />
        <p className="mt-2 text-[.92rem]"><span className="font-semibold">{p.stageName}</span> <span className="text-muted">· {t("step-of", { n: p.step!, total: p.steps! })} · {p.trackName}</span></p>
      </div>
    </Tilt></article>
  );
}
