"use client";

import { useQuery } from "@tanstack/react-query";
import { useParams } from "next/navigation";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { api, unwrap } from "@/lib/api/client";
import { countryName } from "@/lib/countries";
import { Loading, Problem } from "./ui";

export function PublicOrganisation() {
  const t = useTranslations("orgs");
  const format = useFormatter();
  const locale = useLocale();
  const { slug } = useParams<{ slug: string }>();
  const org = useQuery({ queryKey: ["organisation", slug], queryFn: () => unwrap(api.GET("/api/v1/organisations/{slug}", { params: { path: { slug } } })) });
  if (org.error) return <div className="wrap py-16"><Problem error={org.error} /></div>;
  if (!org.data) return <Loading />;
  const o = org.data;
  return (
    <>
      <div className="midnight aurora"><div className="wrap pt-36 pb-14">
        <h1 className="display">{o.name}</h1>
        <p className="mt-3 text-[1.1rem] text-muted">{o.typeName}, {countryName(o.country, locale)}</p>
        {o.verifiedAt && <p className="mt-5"><span className="tag border-brass text-brass-text">{t("official", { date: format.dateTime(new Date(o.verifiedAt), { month: "long", year: "numeric" }) })}</span></p>}
      </div></div>
      <div className="wrap prose-width grid gap-6 py-12 max-lg:max-w-none">
        {o.summary && <p className="text-[1.2rem]">{o.summary}</p>}
        {o.about && <p className="whitespace-pre-line">{o.about}</p>}
        {o.website && <p><a className="link break-all" href={o.website} rel="noopener noreferrer nofollow" target="_blank">{o.website}</a></p>}
        {o.verifiedBasis && <p className="notice border-good"><strong>{t("checked")}</strong> {o.verifiedBasis}</p>}
      </div>
    </>
  );
}
