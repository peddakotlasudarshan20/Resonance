import Link from "next/link";
import { useTranslations } from "next-intl";
import type { Paper } from "@/lib/api/network";

export function PaperCard({ paper: p }: { paper: Paper }) {
  const t = useTranslations("network");
  return (
    <article className="panel wrap-anywhere">
      <p className="flex flex-wrap items-center gap-x-2 text-[.95rem] text-muted"><span className="tag">{t(`paper-${p.kind}`)}</span>{[p.venue, p.year].filter(Boolean).join(", ")}</p>
      <h3 className="mt-2 text-[1.15rem]">{p.url ? <a href={p.url} target="_blank" rel="noopener noreferrer nofollow" className="hover:underline">{p.title}</a> : p.title}</h3>
      {p.authors && <p className="text-muted">{p.authors}</p>}
      {p.summary && <p className="mt-2 line-clamp-4 whitespace-pre-line">{p.summary}</p>}
      <p className="mt-3 text-[.95rem]">{t.rich("added-by", { name: p.memberName, a: (c) => <Link href={`/app/people/${p.memberId}`} className="link">{c}</Link> })}</p>
    </article>
  );
}
