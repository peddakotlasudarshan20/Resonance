"use client";

import { useQuery } from "@tanstack/react-query";
import { useParams } from "next/navigation";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { api, unwrap } from "@/lib/api/client";
import { countryName } from "@/lib/countries";
import Link from "next/link";
import { useOrgNetwork } from "@/lib/network";
import { OpportunityList } from "./network/opportunity";
import { Loading, Problem } from "./ui";

/** Following needs an account, so a visitor is led to one and comes back here. */
function Offers({ slug }: { slug: string }) {
  const t = useTranslations("network");
  const network = useOrgNetwork(slug);
  return <section><div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h2 className="text-[1.4rem]">{t("opportunities")}</h2><span className="flex flex-wrap items-center gap-3"><span className="text-muted">{t("followers", { count: network.data?.followers ?? 0 })}</span><Link href={`/app/follow/${slug}`} className="btn btn-primary">{t("follow")}</Link></span></div><OpportunityList member={false} org={slug} /></section>;
}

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
      <div className="night lamp"><div className="wrap py-10 lg:py-16">
        <h1 className="page-title">{o.name}</h1>
        <p className="mt-3 text-[1rem] text-muted">{o.typeName}, {countryName(o.country, locale)}</p>
        {o.verifiedAt && <p className="mt-5"><span className="tag tag-can">{t("official", { date: format.dateTime(new Date(o.verifiedAt), { month: "long", year: "numeric" }) })}</span></p>}
      </div></div>
      <div className="wrap grid gap-6 py-12 max-lg:max-w-none">
        {o.summary && <p className="text-[1.05rem]">{o.summary}</p>}
        {o.about && <p className="whitespace-pre-line">{o.about}</p>}
        {o.website && <p><a className="link break-all" href={o.website} rel="noopener noreferrer nofollow" target="_blank">{o.website}</a></p>}
        {o.verifiedAt && <Offers slug={o.slug} />}
        {o.verifiedBasis && <p className="notice notice-good"><strong>{t("checked")}</strong> {o.verifiedBasis}</p>}
      </div>
    </>
  );
}
