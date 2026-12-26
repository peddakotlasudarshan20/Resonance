import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { PageHead } from "@/components/prose-page";
import { ContactLines } from "@/components/site-footer";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("contact"))("title") };
}

export default function Page() {
  const t = useTranslations("contact");
  return (
    <>
      <PageHead title={t("title")} intro={t("intro")} />
      <div className="wrap grid gap-8 py-14"><div className="panel max-w-xl text-lg"><ContactLines /></div><p className="prose-width text-muted">{t("note")}</p></div>
    </>
  );
}
