import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { OpportunityList } from "@/components/network/opportunity";
import { PageHead } from "@/components/prose-page";
import { PublicQueries } from "@/components/public-queries";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("network"))("opportunities") };
}

export default function Page() {
  const t = useTranslations("network");
  return <><PageHead title={t("opportunities")} intro={t("opportunities-text")} /><div className="bg-raised"><div className="wrap py-12"><PublicQueries><OpportunityList member={false} /></PublicQueries></div></div></>;
}
