import type { Metadata } from "next";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { OrganisationList } from "@/components/organisation-list";
import { PageHead } from "@/components/prose-page";
import { PublicQueries } from "@/components/public-queries";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("orgs"))("universities-title") };
}

export default function Page() {
  const t = useTranslations("orgs");
  return (
    <>
      <PageHead title={t("universities-title")} intro={t("universities-intro")}><Link href="/join?next=/app/organisations/new" className="btn btn-primary mt-7">{t("universities-add")}</Link></PageHead>
      <div className="wrap py-12"><PublicQueries><OrganisationList category="INSTITUTION,RESEARCH_ORG" empty={t("universities-empty")} /></PublicQueries></div>
    </>
  );
}
