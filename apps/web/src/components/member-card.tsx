import Link from "next/link";
import { useTranslations } from "next-intl";
import type { Schemas } from "@/lib/api/client";
import { fieldColour } from "@/lib/fields";
import { Figure } from "./figure";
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

export function MemberCard({ member, href }: { member: Schemas["MemberCard"]; href?: string }) {
  const t = useTranslations("people");
  return (
    <article className="h-full"><Tilt className="panel lift flex h-full gap-4">
      <Signature fields={member.fields} />
      <div className="min-w-0 grow wrap-anywhere">
        <h3 className="heading break-words">{href ? <Link href={href} className="hover:underline">{member.displayName}</Link> : member.displayName}</h3>
        {member.headline && <p className="break-words">{member.headline}</p>}
        {member.identities.length > 0 && <p className="text-muted">{member.identities.join(", ")}</p>}
        <dl className="mt-2 grid gap-1.5">
          {member.fields.length > 0 && <div><dt className="sr-only">{t("fields")}</dt><dd>{member.fields.map((f) => f.name).join(", ")}</dd></div>}
          {member.offers.length > 0 && <div><dt className="inline font-semibold">{t("offers")} </dt><dd className="inline">{member.offers.slice(0, 5).join(", ")}</dd></div>}
          {member.needs.length > 0 && <div><dt className="inline font-semibold">{t("needs")} </dt><dd className="inline">{member.needs.slice(0, 5).join(", ")}</dd></div>}
        </dl>
        {member.badges.length > 0 && <p className="mt-2 text-good">{member.badges.map((b) => t(`badge-${b}`)).join(" · ")}</p>}
      </div>
    </Tilt></article>
  );
}
