import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { PeopleSearch } from "@/components/people-search";
import { PageHead } from "@/components/prose-page";
import { PublicQueries } from "@/components/public-queries";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("people"))("public-title") };
}

export default function Page() {
  const t = useTranslations("people");
  return <><PageHead title={t("public-title")} intro={t("public-intro")} /><div className="wrap py-12"><PublicQueries><PeopleSearch base="/explore/researchers" /></PublicQueries></div></>;
}
