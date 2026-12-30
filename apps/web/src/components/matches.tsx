"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import { api, unwrap, type Me } from "@/lib/api/client";
import { usePhotos } from "@/lib/photos";
import { AskButton } from "./ask";
import { MemberCard } from "./member-card";
import { Empty, Loading, Problem } from "./ui";

/** People whose skills complete yours, each with the reason. */
export function Matches({ me, most = 12, narrow = false }: { me: Me; most?: number; narrow?: boolean }) {
  const t = useTranslations("collab");
  const format = useFormatter();
  const found = useQuery({ queryKey: ["matches"], refetchInterval: 30_000, queryFn: () => unwrap(api.GET("/api/v1/me/matches")) });
  const photos = usePhotos(found.data?.map((m) => m.member));
  if (found.error) return <Problem error={found.error} retry={() => void found.refetch()} />;
  if (!found.data) return <Loading />;
  if (!found.data.length) {
    const said = !!(me.profile!.skills?.needs.length || me.profile!.skills?.offers.length);
    return <Empty title={said ? t("no-match") : t("tell-us")}>{said ? t("no-match-text") : <Link className="link" href="/app/profile">{t("add-skills")}</Link>}</Empty>;
  }
  return (
    <ul className={`grid grid-cols-1 gap-x-5 gap-y-8 ${narrow ? "md:grid-cols-2 xl:grid-cols-1" : "xl:grid-cols-2"}`}>
      {found.data.slice(0, most).map(({ member, theyCanHelpWith, youCanHelpWith, sharedFields }) => (
        <li key={member.id} className="grid content-start gap-3">
          <MemberCard member={member} href={`/app/people/${member.id}`} photo={photos[member.id]} />
          <div className="flex flex-wrap items-center justify-between gap-3 px-1">
            <ul className="grid grow basis-60 gap-0.5 wrap-anywhere">
              {theyCanHelpWith.length > 0 && <li>{t("why-they", { name: member.displayName, skills: format.list(theyCanHelpWith) })}</li>}
              {youCanHelpWith.length > 0 && <li>{t("why-you", { skills: format.list(youCanHelpWith) })}</li>}
              {sharedFields.length > 0 && <li className="text-muted">{t("why-field", { fields: format.list(sharedFields) })}</li>}
            </ul>
            <AskButton toId={member.id} name={member.displayName} className="btn" />
          </div>
        </li>
      ))}
    </ul>
  );
}
