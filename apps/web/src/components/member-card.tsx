import Link from "next/link";
import { useTranslations } from "next-intl";
import type { Schemas } from "@/lib/api/client";
import { fieldColour } from "@/lib/fields";
import { Figure } from "./figure";
import { Photo } from "./photo";
import { Tilt } from "./tilt";

type FieldRef = Schemas["FieldRef"];

/** A person's figure is made from their first two fields, so everyone has a picture without uploading one. */
export function Signature({ fields, className }: { fields: FieldRef[]; className?: string }) {
  const modes = fields.slice(0, 2).map((f) => ({ n: f.modeN!, m: f.modeM! }));
  return (
    <span className={`grid shrink-0 place-items-center rounded-md border bg-raised p-1.5 text-brass-text ${className ?? "h-16 w-16"}`} style={fields.length === 1 ? { color: fieldColour(fields[0]!.slug!) } : undefined}>
      {modes.length ? <Figure modes={modes} className="h-full w-full" stroke={2.6} /> : <svg viewBox="0 0 24 24" className="h-1/2 w-1/2 text-muted" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4.500 3.500-7 8-7s8 2.500 8 7" /></svg>}
    </span>
  );
}

/** What someone can do has a solid edge, what they look for a dashed one, here as on the front page. */
function Skills({ label, list, wanted = false }: { label: string; list: string[]; wanted?: boolean }) {
  const t = useTranslations("people");
  if (!list.length) return null;
  return (
    <div>
      <dt className="text-[.92rem] text-muted">{label}</dt>
      <dd className="mt-1.5 flex flex-wrap gap-1.5">{list.slice(0, 4).map((s) => <span key={s} className={`tag ${wanted ? "border-dashed border-edge" : "border-brass"}`}>{s}</span>)}{list.length > 4 && <span className="tag">{t("more", { count: list.length - 4 })}</span>}</dd>
    </div>
  );
}

export function MemberCard({ member, href, photo }: { member: Schemas["MemberCard"]; href?: string; photo?: string }) {
  const t = useTranslations("people");
  return (
    <article className="h-full"><Tilt className="panel lift flex h-full flex-col gap-4">
      <div className="flex gap-4">
      {photo ? <Photo name={member.displayName} src={photo} className="h-16 w-16" /> : <Signature fields={member.fields} />}
      <div className="min-w-0 grow wrap-anywhere">
        <h3 className="heading break-words">{href ? <Link href={href} className="hover:underline">{member.displayName}</Link> : member.displayName}</h3>
        {member.headline && <p className="break-words">{member.headline}</p>}
        {member.identities.length > 0 && <p className="text-muted">{member.identities.join(", ")}</p>}
        {member.fields.length > 0 && <p className="text-muted"><span className="sr-only">{t("fields")}: </span>{member.fields.map((f) => f.name).join(", ")}</p>}
        {member.badges.length > 0 && <p className="mt-1 text-good">{member.badges.map((b) => t(`badge-${b}`)).join(" · ")}</p>}
      </div>
      </div>
      {member.offers.length + member.needs.length > 0 && <dl className="grid gap-3 border-t pt-4 sm:grid-cols-2"><Skills label={t("offers")} list={member.offers} /><Skills label={t("needs")} list={member.needs} wanted /></dl>}
    </Tilt></article>
  );
}
