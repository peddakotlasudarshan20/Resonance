import type { Metadata } from "next";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { Catalogue } from "@/components/catalogue";
import { PageHead } from "@/components/prose-page";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("topics"))("title") };
}

export default function Page() {
  const t = useTranslations("topics");
  return (
    <>
      <PageHead title={t("title")} intro={t("intro")}><Link href="/join" className="btn btn-primary mt-7">{t("join")}</Link></PageHead>
      <div className="wrap py-12"><Catalogue /></div>
    </>
  );
}
